from pathlib import Path


REQUIRED_MODELS = [
    "organizations","departments","users","roles","user_roles","permissions",
    "role_permissions","menus","role_menus","customers","projects","project_files",
    "quotations","approval_requests","approval_steps","production_templates",
    "production_tasks","process_steps","process_feedbacks","quality_checklist_templates",
    "quality_checks","quality_check_items","receivables","payments","activity_logs",
]


P1_MODELS = ["quotation_items","materials","config_dashboard_cards"]


def _schema() -> str:
    return Path("packages/database/prisma/schema.prisma").read_text(encoding="utf-8")


def test_required_models_present():
    s = _schema()
    missing = [m for m in REQUIRED_MODELS if f"model {m} " not in s]
    assert not missing, f"missing: {missing}"


def test_p1_models_not_present():
    s = _schema()
    present = [m for m in P1_MODELS if f"model {m} " in s]
    assert not present, f"unexpected P1 models: {present}"
