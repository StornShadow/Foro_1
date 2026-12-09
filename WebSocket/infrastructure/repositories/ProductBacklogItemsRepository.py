from domain.entities.ProductBacklogItemsModels import ProductBacklogItemCreate, ProductBacklogItemUpdate
from domain.shared.operationResult import OperationResult
from domain.shared.queryResult import QueryResult

from infrastructure.database.base_repository import BaseRepository


class ProductBacklogItemRepository(BaseRepository):
    SP_NAME = "[SQM_GENERAL].[USP_ProductBacklogItems]"

    def insert_pbi(
        self,
        pbi: ProductBacklogItemCreate,
        creator_id: int = None
    ) -> OperationResult:

        return self.execute_operation(
            f"""
            EXEC {self.SP_NAME}
                @i_PBISummary = ?,
                @i_PBIDescription = ?,
                @i_PBIsAcceptanceCriteria = ?,
                @i_PBIOwner = ?,
                @i_PBIParentLink = ?,
                @i_PBIStoryPoint = ?,
                @i_PBIStartDate = ?,
                @i_PBIDueDate = ?,
                @i_PBIPriority = ?,
                @i_PBICreatorId = ?,
                @i_PBIStatus = ?,
                @w_Accion = 'I'
            """,
            (
                pbi.PBISummary,
                pbi.PBIDescription,
                pbi.PBIsAcceptanceCriteria,
                pbi.PBIOwner,
                pbi.PBIParentLink,
                pbi.PBIStoryPoint,
                pbi.PBIStartDate,
                pbi.PBIDueDate,
                pbi.PBIPriority,
                creator_id if creator_id is not None else pbi.PBICreatorId,
                pbi.PBIStatus
            )
        )

    def update_pbi(
        self,
        pbi: ProductBacklogItemUpdate,
        modificator_id: int = None
    ) -> OperationResult:

        return self.execute_operation(
            f"""
            EXEC {self.SP_NAME}
                @i_PBIId = ?,
                @i_PBISummary = ?,
                @i_PBIDescription = ?,
                @i_PBIsAcceptanceCriteria = ?,
                @i_PBIOwner = ?,
                @i_PBIParentLink = ?,
                @i_PBIStoryPoint = ?,
                @i_PBIStartDate = ?,
                @i_PBIDueDate = ?,
                @i_PBIPriority = ?,
                @i_PBIModificationDate = ?,
                @i_PBIModificatorId = ?,
                @i_PBIStatus = ?,
                @w_Accion = 'U'
            """,
            (
                pbi.PBIId,
                pbi.PBISummary,
                pbi.PBIDescription,
                pbi.PBIsAcceptanceCriteria,
                pbi.PBIOwner,
                pbi.PBIParentLink,
                pbi.PBIStoryPoint,
                pbi.PBIStartDate,
                pbi.PBIDueDate,
                pbi.PBIPriority,
                pbi.PBIModificationDate,
                modificator_id if modificator_id is not None else pbi.PBIModificatorId,
                pbi.PBIStatus
            )
        )

    def list_pbis(
        self,
        page_number: int = 1,
        rows_per_page: int = 10
    ) -> QueryResult:

        return self.execute_query(
            f"""
            EXEC {self.SP_NAME}
                @i_PageNumber = ?,
                @i_RowsPerPage = ?,
                @w_Accion = 'S'
            """,
            (
                page_number,
                rows_per_page
            )
        )