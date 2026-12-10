"""Gateway tool-row titles for bridge calls follow the client's UI language."""

from agent.i18n import bind_client_language, reset_client_language
from tools.tool_labels import labels_for_call


def _texts(name, args):
    return [label.text for label in labels_for_call(name, args)]


def test_bridge_rows_speak_the_client_language():
    token = bind_client_language("zh")
    try:
        assert _texts("tool_describe", {"names": ["a"]}) == ["正在读取工具详情 · 1 个工具"]
        assert _texts("tool_describe", {"names": ["a", "b"]}) == ["正在读取工具详情 · 2 个工具"]
        assert _texts("tool_search", {"queries": ["git"]}) == ["正在搜索工具 · git"]
        assert _texts("tool_call", {"calls": [{"arguments": {}}]}) == ["未命名调用"]
    finally:
        reset_client_language(token)


def test_bridge_rows_keep_english_plurals():
    token = bind_client_language("en")
    try:
        assert _texts("tool_describe", {"names": ["a"]}) == ["Reading tool details · 1 tool"]
        assert _texts("tool_describe", {"names": ["a", "b"]}) == ["Reading tool details · 2 tools"]
    finally:
        reset_client_language(token)
