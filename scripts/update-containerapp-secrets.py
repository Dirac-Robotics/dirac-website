"""Update existing app secrets without rewriting its hosting-environment link."""
import json
import os
import subprocess
import tempfile
import time


def secret_patch(existing, updates):
    secrets = {item["name"]: dict(item) for item in existing}
    for name, value in updates.items():
        if not value:
            raise ValueError("A required deployment secret is empty")
        secrets[name] = {"name": name, "value": value}
    return {"properties": {"configuration": {"secrets": list(secrets.values())}}}


def main():
    # The CLI's `secret set` uses PUT with the entire resource, including its
    # environment link. PATCH keeps this deployment within the existing app.
    existing = json.loads(subprocess.run([
        "az", "containerapp", "secret", "list", "--name", "dirac-website",
        "--resource-group", "dirac", "--show-values", "--output", "json",
    ], check=True, capture_output=True, text=True).stdout)
    patch = secret_patch(existing, {
        "waitlist-database-url": os.environ["WAITLIST_DATABASE_URL"],
        "acs-connection-string": os.environ["ACS_CONNECTION_STRING"],
        "email-from": os.environ["EMAIL_FROM"],
    })
    subscription = subprocess.run([
        "az", "account", "show", "--query", "id", "--output", "tsv",
    ], check=True, capture_output=True, text=True).stdout.strip()
    url = (f"https://management.azure.com/subscriptions/{subscription}"
           "/resourceGroups/dirac/providers/Microsoft.App/containerApps/dirac-website"
           "?api-version=2025-01-01")
    # Keep credentials out of arguments/logs; the temporary file is mode 0600
    # and is removed even when Azure rejects the operation.
    with tempfile.NamedTemporaryFile(mode="w", suffix=".json") as body:
        json.dump(patch, body)
        body.flush()
        result = subprocess.run([
            "az", "rest", "--method", "patch", "--url", url,
            "--body", f"@{body.name}", "--output", "none",
        ], capture_output=True, text=True)
        if result.returncode:
            detail = result.stderr
            for secret in patch["properties"]["configuration"]["secrets"]:
                if secret.get("value"):
                    detail = detail.replace(secret["value"], "[REDACTED]")
            raise RuntimeError(detail[:2000])
    for _ in range(60):
        app = json.loads(subprocess.run([
            "az", "containerapp", "show", "--name", "dirac-website",
            "--resource-group", "dirac", "--output", "json",
        ], check=True, capture_output=True, text=True).stdout)
        properties = app["properties"]
        state = properties.get("provisioningState")
        names = {s["name"] for s in properties["configuration"]["secrets"]}
        if state == "Succeeded" and "waitlist-database-url" in names:
            print("Website secrets updated; hosting environment preserved.")
            return
        if state in ("Failed", "Canceled"):
            raise RuntimeError("Azure did not complete the secret update")
        time.sleep(5)
    raise TimeoutError("Azure secret update did not finish within five minutes")


if __name__ == "__main__":
    main()
