from dataclasses import dataclass
from typing import Any, Callable, Type

from fastapi import APIRouter, Body, Depends, HTTPException, Query
from pydantic import BaseModel

from domain.entities.ActivityTypesModels import ActivityTypeCreate, ActivityTypeUpdate
from domain.entities.BusinessValuesModels import BusinessValueCreate, BusinessValueUpdate
from domain.entities.EpicsModels import EpicCreate, EpicUpdate
from domain.entities.FeaturesModels import FeatureCreate, FeatureUpdate
from domain.entities.InitiativesModels import InitiativeCreate, InitiativeUpdate
from domain.entities.PrioritiesModels import PriorityCreate, PriorityUpdate
from domain.entities.ProductBacklogItemsModels import (
    ProductBacklogItemCreate,
    ProductBacklogItemUpdate,
)
from domain.entities.RolesModels import RoleCreate, RoleUpdate
from domain.entities.StatusModels import StatusCreate, StatusUpdate
from domain.entities.TaskCommentsModels import TaskCommentCreate, TaskCommentUpdate
from domain.entities.TaskModels import TaskCreate, TaskUpdate
from infrastructure.repositories.ActivityTypeRepository import ActivityTypeRepository
from infrastructure.repositories.BusinessValuesRepository import BusinessValueRepository
from infrastructure.repositories.EpicsRepository import EpicRepository
from infrastructure.repositories.FeaturesRepository import FeatureRepository
from infrastructure.repositories.InitiativesRepository import InitiativeRepository
from infrastructure.repositories.PrioritiesRepository import PriorityRepository
from infrastructure.repositories.ProductBacklogItemsRepository import (
    ProductBacklogItemRepository,
)
from infrastructure.repositories.RolesRepository import RoleRepository
from infrastructure.repositories.StatusRepository import StatusRepository
from infrastructure.repositories.TaskCommentRepository import TaskCommentRepository
from infrastructure.repositories.TaskRepository import TaskRepository
from presentation.security import get_current_user, require_admin
from presentation.states.generic_states import OperationResponse, QueryResponse


@dataclass(frozen=True)
class ResourceDefinition:
    path: str
    repository: Type[Any]
    create_model: Type[BaseModel]
    update_model: Type[BaseModel]
    create_method: str
    update_method: str
    list_method: str
    admin_write: bool = False


CATALOG_RESOURCES = (
    ResourceDefinition(
        "activity-types",
        ActivityTypeRepository,
        ActivityTypeCreate,
        ActivityTypeUpdate,
        "insert_activity_type",
        "update_activity_type",
        "list_activity_types",
        admin_write=True,
    ),
    ResourceDefinition(
        "business-values",
        BusinessValueRepository,
        BusinessValueCreate,
        BusinessValueUpdate,
        "insert_business_value",
        "update_business_value",
        "list_business_values",
        admin_write=True,
    ),
    ResourceDefinition(
        "priorities",
        PriorityRepository,
        PriorityCreate,
        PriorityUpdate,
        "insert_priority",
        "update_priority",
        "list_priorities",
        admin_write=True,
    ),
    ResourceDefinition(
        "statuses",
        StatusRepository,
        StatusCreate,
        StatusUpdate,
        "insert_status",
        "update_status",
        "list_status",
        admin_write=True,
    ),
    ResourceDefinition(
        "roles",
        RoleRepository,
        RoleCreate,
        RoleUpdate,
        "insert_role",
        "update_role",
        "list_roles",
        admin_write=True,
    ),
)

PLANNING_RESOURCES = (
    ResourceDefinition(
        "initiatives",
        InitiativeRepository,
        InitiativeCreate,
        InitiativeUpdate,
        "insert_initiative",
        "update_initiative",
        "list_initiatives",
    ),
    ResourceDefinition(
        "epics",
        EpicRepository,
        EpicCreate,
        EpicUpdate,
        "insert_epic",
        "update_epic",
        "list_epics",
    ),
    ResourceDefinition(
        "features",
        FeatureRepository,
        FeatureCreate,
        FeatureUpdate,
        "insert_feature",
        "update_feature",
        "list_features",
    ),
    ResourceDefinition(
        "product-backlog-items",
        ProductBacklogItemRepository,
        ProductBacklogItemCreate,
        ProductBacklogItemUpdate,
        "insert_pbi",
        "update_pbi",
        "list_pbis",
    ),
    ResourceDefinition(
        "tasks",
        TaskRepository,
        TaskCreate,
        TaskUpdate,
        "insert_task",
        "update_task",
        "list_tasks",
    ),
    ResourceDefinition(
        "task-comments",
        TaskCommentRepository,
        TaskCommentCreate,
        TaskCommentUpdate,
        "insert_task_comment",
        "update_task_comment",
        "list_task_comments",
    ),
)


def _raise_for_operation_error(result: Any) -> None:
    if result.status_code >= 400:
        status_code = result.status_code if result.status_code <= 599 else 500
        raise HTTPException(status_code=status_code, detail=result.message_user)


def _require_write_permission(
    resource: ResourceDefinition,
    current_user: dict[str, int | str],
) -> None:
    if resource.admin_write:
        require_admin(current_user)


def _build_list_handler(resource: ResourceDefinition) -> Callable[..., QueryResponse]:
    def list_records(
        page_number: int = Query(1, ge=1),
        rows_per_page: int = Query(20, ge=1, le=100),
        current_user: dict[str, int | str] = Depends(get_current_user),
    ) -> QueryResponse:
        result = getattr(resource.repository(), resource.list_method)(
            page_number=page_number,
            rows_per_page=rows_per_page,
        )
        _raise_for_operation_error(result)
        return result

    list_records.__name__ = f"list_{resource.path.replace('-', '_')}"
    return list_records


def _build_create_handler(resource: ResourceDefinition) -> Callable[..., OperationResponse]:
    def create_record(
        payload: dict[str, Any] = Body(...),
        current_user: dict[str, int | str] = Depends(get_current_user),
    ) -> OperationResponse:
        _require_write_permission(resource, current_user)
        result = getattr(resource.repository(), resource.create_method)(
            payload,
            creator_id=int(current_user["sub"]),
        )
        _raise_for_operation_error(result)
        return result

    create_record.__name__ = f"create_{resource.path.replace('-', '_')}"
    create_record.__annotations__["payload"] = resource.create_model
    return create_record


def _build_update_handler(resource: ResourceDefinition) -> Callable[..., OperationResponse]:
    def update_record(
        payload: dict[str, Any] = Body(...),
        current_user: dict[str, int | str] = Depends(get_current_user),
    ) -> OperationResponse:
        _require_write_permission(resource, current_user)
        result = getattr(resource.repository(), resource.update_method)(
            payload,
            modificator_id=int(current_user["sub"]),
        )
        _raise_for_operation_error(result)
        return result

    update_record.__name__ = f"update_{resource.path.replace('-', '_')}"
    update_record.__annotations__["payload"] = resource.update_model
    return update_record


def _build_router(prefix: str, tag: str, resources: tuple[ResourceDefinition, ...]) -> APIRouter:
    router = APIRouter(prefix=prefix, tags=[tag])

    for resource in resources:
        router.add_api_route(
            f"/{resource.path}/list",
            _build_list_handler(resource),
            methods=["GET"],
            response_model=QueryResponse,
        )
        router.add_api_route(
            f"/{resource.path}/create",
            _build_create_handler(resource),
            methods=["POST"],
            response_model=OperationResponse,
            status_code=201,
        )
        router.add_api_route(
            f"/{resource.path}/update",
            _build_update_handler(resource),
            methods=["PUT"],
            response_model=OperationResponse,
        )

    return router


catalogs_router = _build_router(
    "/websocket/catalogs",
    "Catalogs",
    CATALOG_RESOURCES,
)
planning_router = _build_router(
    "/websocket/planning",
    "Planning",
    PLANNING_RESOURCES,
)
