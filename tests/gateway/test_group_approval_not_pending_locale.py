"""A translated "approval no longer pending" refusal still reaches the wire as its English reason."""

import pytest

from agent.i18n import bind_client_language, reset_client_language
from gateway.session_group_controls import _execution_control
from persistence.core.errors import AuthorityRefusal
from persistence_assembly import open_persistence, profile_scope
from tests.tui_gateway.test_hosted_room_stop_replay import _service


@pytest.fixture
def db(tmp_path):
    """The store handle on the test home's state.db, closed at teardown."""
    with open_persistence(profile_scope(home=tmp_path)) as handle:
        yield handle


def test_an_answer_to_no_pending_approval_keeps_the_wire_reason_under_a_translated_ui(db):
    service = _service(db)
    service.create_room(room_id="room", name="Approvals", members=[
        {"member_id": "default", "profile": "default", "handle": "hermes"},
        {"member_id": "ops", "profile": "ops", "handle": "ops"}])
    token = bind_client_language("zh")
    try:
        with pytest.raises(AuthorityRefusal) as refused:
            _execution_control(service, "groups.approve", {
                "room_id": "room", "member_id": "ops", "task_id": "task", "execution_generation": 1,
                "request_id": "stale", "choice": "once"})
    finally:
        reset_client_language(token)
    assert refused.value.reason == "room approval is no longer pending"
    # The service's own refusal kept its translated copy for the Desktop surface.
    assert "room approval" not in str(refused.value.__cause__)
