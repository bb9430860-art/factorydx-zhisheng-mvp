import subprocess


TABLES = [
    "organizations","departments","users","roles","user_roles","permissions",
    "role_permissions","menus","role_menus","customers","projects","project_files",
    "quotations","approval_requests","approval_steps","production_templates",
    "production_tasks","process_steps","process_feedbacks","quality_checklist_templates",
    "quality_checks","quality_check_items","receivables","payments","activity_logs",
]


def main() -> None:
    missing = []
    for t in TABLES:
        sql = f"select to_regclass('public.{t}') is not null;"
        r = subprocess.run(
            ["docker", "exec", "factorydx-postgres", "psql", "-U", "postgres", "-d", "factorydx", "-c", sql, "-t", "-A"],
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="ignore",
        )
        if r.stdout.strip() != "t":
            missing.append(t)
    if missing:
        print("FAIL missing:", ",".join(missing))
        raise SystemExit(1)
    print("OK db tables 25")


if __name__ == "__main__":
    main()
