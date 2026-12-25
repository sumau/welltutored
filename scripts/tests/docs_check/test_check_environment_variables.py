from scripts.docs_check.check_environment_variables import (
    check_environment_variables,
    find_environment_variables,
)
from scripts.docs_check.utils import Reference
from scripts.tests.docs_check.references import found


def test_finds_the_variables_typescript_reads_by_name() -> None:
    source = """\
const port = process.env.PORT ?? '8080';
const level = process.env["LOG_LEVEL"];
const {
  DATABASE_URL,
  NODE_ENV: mode = 'development',
  ...rest
} = process.env;
const value = process.env[key];
process.env.TRUSTED_ORIGINS = 'https://example.test';
if (process.env.CI === 'true') {}
const options = { ...process.env };
"""

    assert found(find_environment_variables(source, "lib/example.ts")) == [
        (1, "PORT"),
        (2, "LOG_LEVEL"),
        (3, "DATABASE_URL"),
        (3, "NODE_ENV"),
        (10, "CI"),
    ]


def test_finds_the_variables_python_reads_settings_included() -> None:
    source = """\
class Settings(BaseSettings):
    model_config = SettingsConfigDict(extra='ignore')

    database_url: str = Field(
        default="postgres://localhost", min_length=1
    )
    log_level: str = "info"


class Other(BaseModel):
    not_a_setting: str

origin = os.environ.get("PUBLIC_ORIGIN", "")
root = os.environ["WEB_CLIENT_ROOT"]
os.environ["PORT"] = "8080"
"""

    assert found(find_environment_variables(source, "app/example.py")) == [
        (4, "DATABASE_URL"),
        (7, "LOG_LEVEL"),
        (13, "PUBLIC_ORIGIN"),
        (14, "WEB_CLIENT_ROOT"),
    ]


def test_reports_a_variable_the_configuration_page_does_not_name() -> None:
    reads = [
        Reference("lib/example.ts", 1, "PORT"),
        Reference("lib/example.ts", 2, "BASE_PATH"),
        Reference("lib/example.ts", 3, "LOG_LEVEL"),
    ]
    configuration = "| `PORT` | runtime |\n\nLOG_LEVEL is mentioned, but not as code."
    advice = (
        "but docs/configuration.md does not name it. Add it to the table, or to the paragraph on "
        "variables only the tooling reads."
    )

    assert check_environment_variables(reads, configuration) == [
        f'lib/example.ts:2: the code reads "BASE_PATH", {advice}',
        f'lib/example.ts:3: the code reads "LOG_LEVEL", {advice}',
    ]
