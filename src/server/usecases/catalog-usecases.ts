import type { EquipmentModel, HistoryModel, StatusModel } from '../domain/models';
import { isValidWorkOrderStatus } from '../domain/work-order-status';
import { ApiError } from '../errors/api-error';
import {
  createCatalogRepository,
  type CatalogRepository,
  type SaveHistoryInput,
} from '../repositories/catalog-repository';

export function createRetrieveAllEquipmentsUseCase(
  repo: CatalogRepository = createCatalogRepository(),
) {
  return {
    async execute(): Promise<EquipmentModel[]> {
      return repo.findAllEquipments();
    },
  };
}

export function createRetrieveEquipmentByIdUseCase(
  repo: CatalogRepository = createCatalogRepository(),
) {
  return {
    async execute(id: number): Promise<EquipmentModel> {
      if (!Number.isInteger(id) || id < 0) {
        throw ApiError.badRequest('invalid equipment id');
      }
      const equipment = await repo.findEquipmentById(id);
      if (!equipment) {
        throw ApiError.notFound('equipment', id);
      }
      return equipment;
    },
  };
}

export function createRetrieveAllStatusesUseCase(
  repo: CatalogRepository = createCatalogRepository(),
) {
  return {
    async execute(): Promise<StatusModel[]> {
      return repo.findAllStatuses();
    },
  };
}

export function createRetrieveAllHistoryUseCase(
  repo: CatalogRepository = createCatalogRepository(),
) {
  return {
    async execute(): Promise<HistoryModel[]> {
      return repo.findAllHistory();
    },
  };
}

export function createSaveHistoryUseCase(repo: CatalogRepository = createCatalogRepository()) {
  return {
    async execute(input: SaveHistoryInput): Promise<HistoryModel> {
      if (!Number.isInteger(input.workOrderId) || input.workOrderId <= 0) {
        throw ApiError.badRequest('invalid work order id for history');
      }
      if (!isValidWorkOrderStatus(input.statusId)) {
        throw ApiError.badRequest('invalid work order status for history');
      }
      return repo.saveHistory(input);
    },
  };
}
