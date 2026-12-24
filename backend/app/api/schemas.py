"""The shapes the API sends. Kept apart from the tables in models.py, so a
private column can't reach a response by accident."""

from pydantic import BaseModel, ConfigDict
from pydantic.alias_generators import to_camel


class ApiModel(BaseModel):
    """Base for every response: `price_pence` here is `pricePence` in the JSON.

    `from_attributes` lets `model_validate` read a table row as well as a dict.
    """

    model_config = ConfigDict(alias_generator=to_camel, populate_by_name=True, from_attributes=True)
