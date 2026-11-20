from __future__ import annotations

from typing import Generic, TypeVar

from ..models.base import Base
from ..repositories.base_repository import BaseRepository

T = TypeVar("T", bound=Base)


class BaseService(Generic[T]):
    def __init__(self, repository: BaseRepository[T]) -> None:
        self.repository = repository

    def create(self, entity: T) -> T:
        return self.repository.create(entity)

    def get_by_id(self, entity_id: int) -> T | None:
        return self.repository.get_by_id(entity_id)

    def get_all(self) -> list[T]:
        return self.repository.get_all()

    def update(self, entity: T) -> T:
        return self.repository.update(entity)

    def delete(self, entity_id: int) -> bool:
        return self.repository.delete(entity_id)
