"""Onboard the dev Home Assistant (first run), store a long-lived token, wait for RUNNING,
assign the test entities to floors and areas, and create the UI-editable dashboard /plooum-edit.

Idempotent: skips onboarding if dev/.ha-token already holds a valid token, only creates
missing floors/areas, and only creates /plooum-edit if it does not exist (seeded from
dashboards/plooum-test.yaml).
Run with the dev venv: dev/.venv/bin/python dev/bootstrap.py (dev/ha.sh start does it).
"""

import argparse
import asyncio
import time
from pathlib import Path

import aiohttp
import yaml

from ha_env import ha_url

URL = ha_url()  # this checkout's instance (dev/.ha-port), or HA_URL / --url
CLIENT_ID = URL + "/"
# Test credentials of the local dev instance only (bound to 127.0.0.1).
USERNAME = "dev"
PASSWORD = "plooum-dev"
TOKEN_FILE = Path(__file__).parent / ".ha-token"
SEED_DASHBOARD = Path(__file__).parent / "ha-config" / "dashboards" / "plooum-test.yaml"
EDIT_DASHBOARD = "plooum-edit"

# Floors, areas and their entities, used by the floorplan card's auto-discovery.
# Area ids are derived from names by HA (e.g. "Living Room" -> living_room);
# Living Room, Kitchen and Bedroom already exist after onboarding.
FLOORS = {"Ground Floor": 0, "Upstairs": 1}
AREAS = {
    "Living Room": (
        "Ground Floor",
        [
            "light.living_room_light",
            "switch.tv_plug",
            "sensor.living_room_temperature",
            "sensor.living_room_humidity",
            "cover.living_room_cover",
        ],
    ),
    "Kitchen": ("Ground Floor", ["light.kitchen_light", "sensor.kitchen_temperature"]),
    "Hallway": ("Ground Floor", ["binary_sensor.front_door", "binary_sensor.hallway_motion"]),
    "Bedroom": ("Upstairs", ["light.bedroom_light", "sensor.bedroom_temperature", "cover.bedroom_cover"]),
    "Bathroom": ("Upstairs", []),  # empty room on purpose
}


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


async def token_is_valid(session: aiohttp.ClientSession) -> bool:
    if not TOKEN_FILE.exists():
        return False
    async with session.get(f"{URL}/api/", headers=auth_headers(TOKEN_FILE.read_text().strip())) as resp:
        return resp.status == 200


async def get_auth_code(session: aiohttp.ClientSession, steps: dict[str, bool]) -> str:
    if not steps.get("user"):
        async with session.post(
            f"{URL}/api/onboarding/users",
            json={
                "client_id": CLIENT_ID,
                "name": "Dev",
                "username": USERNAME,
                "password": PASSWORD,
                "language": "en",
            },
        ) as resp:
            resp.raise_for_status()
            return (await resp.json())["auth_code"]

    async with session.post(
        f"{URL}/auth/login_flow",
        json={"client_id": CLIENT_ID, "handler": ["homeassistant", None], "redirect_uri": CLIENT_ID},
    ) as resp:
        resp.raise_for_status()
        flow_id = (await resp.json())["flow_id"]
    async with session.post(
        f"{URL}/auth/login_flow/{flow_id}",
        json={"client_id": CLIENT_ID, "username": USERNAME, "password": PASSWORD},
    ) as resp:
        resp.raise_for_status()
        return (await resp.json())["result"]


async def onboard(session: aiohttp.ClientSession) -> None:
    async with session.get(f"{URL}/api/onboarding") as resp:
        steps = {s["step"]: s["done"] for s in await resp.json()}

    code = await get_auth_code(session, steps)
    async with session.post(
        f"{URL}/auth/token",
        data={"grant_type": "authorization_code", "code": code, "client_id": CLIENT_ID},
    ) as resp:
        resp.raise_for_status()
        access_token = (await resp.json())["access_token"]

    remaining = {
        "core_config": {},
        "analytics": {},
        "integration": {"client_id": CLIENT_ID, "redirect_uri": CLIENT_ID},
    }
    for step, payload in remaining.items():
        if not steps.get(step, True):
            async with session.post(
                f"{URL}/api/onboarding/{step}", json=payload, headers=auth_headers(access_token)
            ) as resp:
                resp.raise_for_status()

    async with session.ws_connect(f"{URL}/api/websocket") as ws:
        await ws.receive_json()  # auth_required
        await ws.send_json({"type": "auth", "access_token": access_token})
        if (await ws.receive_json())["type"] != "auth_ok":
            raise RuntimeError("websocket auth failed")
        await ws.send_json(
            {
                "id": 1,
                "type": "auth/long_lived_access_token",
                "client_name": f"plooum-dev-{int(time.time())}",
                "lifespan": 3650,
            }
        )
        result = await ws.receive_json()
        if not result.get("success"):
            raise RuntimeError(f"long-lived token creation failed: {result}")

    TOKEN_FILE.write_text(result["result"] + "\n")
    TOKEN_FILE.chmod(0o600)
    print(f"Onboarding done, token written to {TOKEN_FILE}")


async def wait_running(session: aiohttp.ClientSession) -> None:
    """Template entities stay `unknown` until the core reaches RUNNING."""
    headers = auth_headers(TOKEN_FILE.read_text().strip())
    for _ in range(120):
        async with session.get(f"{URL}/api/config", headers=headers) as resp:
            if (await resp.json())["state"] == "RUNNING":
                return
        await asyncio.sleep(1)
    raise RuntimeError("Home Assistant did not reach RUNNING within 120 s")


class WsClient:
    """Minimal authenticated websocket client (one command at a time)."""

    def __init__(self, ws: aiohttp.ClientWebSocketResponse) -> None:
        self.ws = ws
        self.msg_id = 0

    @classmethod
    async def connect(cls, session: aiohttp.ClientSession) -> "WsClient":
        ws = await session.ws_connect(f"{URL}/api/websocket")
        await ws.receive_json()  # auth_required
        await ws.send_json({"type": "auth", "access_token": TOKEN_FILE.read_text().strip()})
        await ws.receive_json()  # auth_ok
        return cls(ws)

    async def call(self, **msg) -> dict:
        self.msg_id += 1
        await self.ws.send_json({"id": self.msg_id, **msg})
        result = await self.ws.receive_json()
        if not result.get("success"):
            raise RuntimeError(f"{msg['type']} failed: {result}")
        return result["result"]


async def ensure_areas(session: aiohttp.ClientSession) -> None:
    """Create the test floors/areas if missing and (re)assign their entities."""
    client = await WsClient.connect(session)
    try:
        floors = {f["name"]: f["floor_id"] for f in await client.call(type="config/floor_registry/list")}
        for name, level in FLOORS.items():
            if name not in floors:
                floor = await client.call(type="config/floor_registry/create", name=name, level=level)
                floors[name] = floor["floor_id"]

        areas = {a["name"]: a for a in await client.call(type="config/area_registry/list")}
        for name, (floor_name, entity_ids) in AREAS.items():
            area = areas.get(name)
            if area is None:
                area = await client.call(type="config/area_registry/create", name=name, floor_id=floors[floor_name])
            elif area["floor_id"] != floors[floor_name]:
                await client.call(type="config/area_registry/update", area_id=area["area_id"], floor_id=floors[floor_name])
            for entity_id in entity_ids:
                await client.call(type="config/entity_registry/update", entity_id=entity_id, area_id=area["area_id"])
    finally:
        await client.ws.close()


async def ensure_english(session: aiohttp.ClientSession) -> None:
    """Set the dev user's language to English, so a browser in another locale (the pane) still sees "Edit" / "27.3"."""
    client = await WsClient.connect(session)
    try:
        value = {"language": "en", "number_format": "language", "time_format": "language"}
        await client.call(type="frontend/set_user_data", key="language", value=value)
    finally:
        await client.ws.close()


async def ensure_edit_dashboard(session: aiohttp.ClientSession) -> None:
    """Storage-mode dashboard: the only kind whose cards can be edited in the UI (card editors)."""
    async with session.ws_connect(f"{URL}/api/websocket") as ws:
        await ws.receive_json()  # auth_required
        await ws.send_json({"type": "auth", "access_token": TOKEN_FILE.read_text().strip()})
        await ws.receive_json()  # auth_ok

        async def call(msg_id: int, **msg) -> dict:
            await ws.send_json({"id": msg_id, **msg})
            result = await ws.receive_json()
            if not result.get("success"):
                raise RuntimeError(f"{msg['type']} failed: {result}")
            return result["result"]

        dashboards = await call(1, type="lovelace/dashboards/list")
        if any(d["url_path"] == EDIT_DASHBOARD for d in dashboards):
            return
        await call(
            2,
            type="lovelace/dashboards/create",
            url_path=EDIT_DASHBOARD,
            title="Plooum Edit",
            icon="mdi:pencil",
            show_in_sidebar=True,
            require_admin=False,
            mode="storage",
        )
        await call(3, type="lovelace/config/save", url_path=EDIT_DASHBOARD, config=yaml.safe_load(SEED_DASHBOARD.read_text()))
        print(f"Dashboard /{EDIT_DASHBOARD} created")


def _week(points: list[tuple[str, object]], weekend: list[tuple[str, object]] | None = None) -> dict:
    days = ("mon", "tue", "wed", "thu", "fri", "sat", "sun")
    return {d: [{"at": a, "value": v} for a, v in (weekend if weekend and d in ("sat", "sun") else points)] for d in days}


async def ensure_climate_scheduler(session: aiohttp.ClientSession) -> None:
    """Set up Plooum Climate Scheduler (linked by dev/ha.sh) with two programs and a Holidays profile, once."""
    headers = auth_headers(TOKEN_FILE.read_text().strip())
    async with session.get(f"{URL}/api/config/config_entries/entry?domain=plooum_climate_scheduler", headers=headers) as r:
        entries = await r.json() if r.status == 200 else []
    if not any(e.get("domain") == "plooum_climate_scheduler" for e in entries):
        async with session.post(f"{URL}/api/config/config_entries/flow", headers=headers,
                                json={"handler": "plooum_climate_scheduler"}) as r:
            if r.status != 200:
                print("Plooum Climate Scheduler not installed (see dev/ha.sh): climate schedule card untestable")
                return
            flow = await r.json()
        async with session.post(f"{URL}/api/config/config_entries/flow/{flow['flow_id']}", headers=headers, json={}) as r:
            r.raise_for_status()
    client = await WsClient.connect(session)
    try:
        config = (await client.call(type="plooum_climate_scheduler/get"))["config"]
        if config["programs"]:
            return
        profiles = await client.call(type="plooum_climate_scheduler/profiles/save",
                                     profiles=[{"id": "default", "name": "Default"}, {"name": "Holidays"}])
        holidays = profiles[1]["id"]
        # The owner's example: living room 17 then 21 from 17:00; bedroom 17, 15 from 08:00, 20 from 18:00.
        await client.call(type="plooum_climate_scheduler/program/save", program={
            "name": "Living room", "entities": ["climate.living_room_thermostat"],
            "profiles": {
                "default": _week([("00:00", 17), ("17:00", 21)], [("00:00", 17), ("08:00", 21)]),
                holidays: _week([("00:00", 17), ("09:00", 21)]),
            },
        })
        await client.call(type="plooum_climate_scheduler/program/save", program={
            "name": "Bedroom", "entities": ["climate.bedroom_thermostat"],
            "profiles": {
                "default": _week([("00:00", 17), ("08:00", 15), ("18:00", 20), ("23:00", "off")]),
                holidays: _week([("00:00", 17), ("10:00", 15), ("18:00", 20)]),
            },
        })
        print("Plooum Climate Scheduler: programs Living room, Bedroom and profile Holidays created")
    finally:
        await client.ws.close()


async def ensure_vacuum(session: aiohttp.ClientSession) -> None:
    """Set up Plooum Vacuum (linked by dev/ha.sh) on its pretend robot, with two planned cleanings, once."""
    headers = auth_headers(TOKEN_FILE.read_text().strip())
    async with session.get(f"{URL}/api/config/config_entries/entry?domain=plooum_vacuum", headers=headers) as r:
        if r.status == 200 and any(e.get("domain") == "plooum_vacuum" for e in await r.json()):
            return
    flows = f"{URL}/api/config/config_entries/flow"
    async with session.post(flows, headers=headers, json={"handler": "plooum_vacuum"}) as r:
        if r.status != 200:
            print("Plooum Vacuum not installed (see dev/ha.sh): vacuum card untestable")
            return
        flow = await r.json()
    # Values of tests/fake_d10.py
    for step in ({"next_step_id": "manual"}, {"host": "127.0.0.1", "port": 6669, "device_id": "fake0000000000000000",
                                              "local_key": "0123456789abcdef", "p2p_password": "1a2b3c4d"}):
        async with session.post(f"{flows}/{flow['flow_id']}", headers=headers, json=step) as r:
            result = await r.json()
    if result.get("type") != "create_entry":
        print(f"Plooum Vacuum: the pretend robot was not set up ({result.get('errors')})")
        return
    client = await WsClient.connect(session)
    try:
        for schedule in (
            {"name": "Kitchen at noon", "when": {"type": "weekly", "days": [0, 1, 2, 3, 4], "time": "13:30"},
             "job": {"kind": "rooms", "rooms": [1], "times": 2, "clean_mode": "both_work", "suction": "max", "water": "middle"}},
            {"name": "Before the party", "enabled": False, "when": {"type": "dates", "dates": ["2030-06-21"], "time": "16:00"}, "job": {"kind": "all"}},
        ):
            await client.call(type="plooum_vacuum/schedule/save", entity_id="vacuum.ultenic_d10", schedule=schedule)
    finally:
        await client.ws.close()


async def ensure_cover_scheduler(session: aiohttp.ClientSession) -> None:
    """Set up Plooum Cover Scheduler (linked by dev/ha.sh) with two groups, once."""
    headers = auth_headers(TOKEN_FILE.read_text().strip())
    async with session.get(f"{URL}/api/config/config_entries/entry?domain=plooum_cover_scheduler", headers=headers) as r:
        entries = await r.json() if r.status == 200 else []
    if not any(e.get("domain") == "plooum_cover_scheduler" for e in entries):
        async with session.post(f"{URL}/api/config/config_entries/flow", headers=headers,
                                json={"handler": "plooum_cover_scheduler"}) as r:
            if r.status != 200:
                print("Plooum Cover Scheduler not installed (see dev/ha.sh)")
                return
            flow = await r.json()
        async with session.post(f"{URL}/api/config/config_entries/flow/{flow['flow_id']}", headers=headers, json={}) as r:
            r.raise_for_status()
    client = await WsClient.connect(session)
    try:
        config = (await client.call(type="plooum_cover_scheduler/get"))["config"]
        if config["groups"]:
            return
        # Ground floor: up at 07:00 (09:00 on the weekend), down at the end of the civil dusk; the living
        # room cover is held up while the front door is open.
        await client.call(type="plooum_cover_scheduler/group/save", group={
            "name": "Ground floor",
            "covers": ["cover.living_room_cover", "cover.kitchen_cover", "cover.hallway_cover"],
            "weekday": {"open": {"type": "time", "at": "07:00"}, "close": {"type": "sun", "sun": "civil"}},
            "weekend": {"open": {"type": "time", "at": "09:00"}, "close": {"type": "sun", "sun": "civil"}},
            "doors": {"cover.living_room_cover": ["binary_sensor.front_door"]},
            "stagger": 2,
        })
        # Bedroom: at sunrise but not before 07:30, half open; down at sunset.
        await client.call(type="plooum_cover_scheduler/group/save", group={
            "name": "Bedroom",
            "covers": ["cover.bedroom_cover"],
            "weekday": {"open": {"type": "sun", "sun": "horizon", "not_before": "07:30", "position": 50},
                        "close": {"type": "sun", "sun": "horizon"}},
        })
        print("Plooum Cover Scheduler: groups Ground floor and Bedroom created")
    finally:
        await client.ws.close()


async def main() -> None:
    async with aiohttp.ClientSession() as session:
        if not await token_is_valid(session):
            await onboard(session)
        await wait_running(session)
        await ensure_areas(session)
        await ensure_english(session)
        await ensure_edit_dashboard(session)
        await ensure_climate_scheduler(session)
        await ensure_cover_scheduler(session)
        await ensure_vacuum(session)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description="Onboard and seed the dev HA of this checkout.")
    ap.add_argument("--url", help="HA base URL (default: dev/.ha-port, or HA_URL)")
    args = ap.parse_args()
    if args.url:
        URL = ha_url(args.url)
        CLIENT_ID = URL + "/"
    asyncio.run(main())
