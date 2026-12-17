import { parseDateToSql, sqlDateToTimestamp } from '../domain/date-util';
import {
  applyWorkOrderStatusTransition,
  type LogisticItemModel,
  type PaginatedResult,
  type WorkOrderModel,
} from '../domain/models';
import { isValidWorkOrderStatus } from '../domain/work-order-status';
import { ApiError } from '../errors/api-error';
import {
  createWorkOrderRepository,
  type WorkOrderRepository,
} from '../repositories/work-order-repository';
import {
  createRetrieveEquipmentByIdUseCase,
  createSaveHistoryUseCase,
} from './catalog-usecases';
import { createRetrieveClientByIdUseCase } from './client-usecases';

export interface CreateWorkOrderInput {
  clientId: number;
  admissionDate: string | null;
  equipmentId: number;
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  failure: string | null;
  lastStatus: number;
  lastObservation: string | null;
  deliverDate: string | null;
  warranty: string | null;
  finalAmount: number | null;
  approximateAmount: string | null;
  isPickup: boolean;
  pickedUp: boolean;
  isDelivery: boolean;
  delivered: boolean;
  dateChange: string | null;
}

export interface UpdateWorkOrderInput extends Omit<CreateWorkOrderInput, 'clientId'> {
  id: number;
}

function parseOptionalDateOrThrow(raw: string | null, fieldName: string): string | null {
  if (!raw) {
    return null;
  }
  try {
    return parseDateToSql(raw);
  } catch {
    throw ApiError.badRequest(`invalid ${fieldName} format`);
  }
}

export function createRetrieveAllWorkOrdersUseCase(
  repo: WorkOrderRepository = createWorkOrderRepository(),
) {
  return {
    async execute(page: number, limit: number): Promise<PaginatedResult<WorkOrderModel>> {
      return repo.findAll(page, limit);
    },
  };
}

export function createFilterWorkOrdersUseCase(
  repo: WorkOrderRepository = createWorkOrderRepository(),
) {
  return {
    async execute(
      lastStatus: number,
      brand: string,
      page: number,
      limit: number,
    ): Promise<PaginatedResult<WorkOrderModel>> {
      let statusFilter: number | null = null;
      if (lastStatus !== -1) {
        if (!isValidWorkOrderStatus(lastStatus)) {
          throw ApiError.badRequest('invalid work order status');
        }
        statusFilter = lastStatus;
      }

      const trimmedBrand = brand.trim();
      const normalizedBrand = trimmedBrand.toLowerCase() === 'null' ? '' : trimmedBrand;

      return repo.findFiltered(statusFilter, normalizedBrand, page, limit);
    },
  };
}

export function createRetrieveWorkOrderByIdUseCase(
  repo: WorkOrderRepository = createWorkOrderRepository(),
) {
  return {
    async execute(id: number): Promise<WorkOrderModel> {
      if (!Number.isInteger(id) || id <= 0) {
        throw ApiError.badRequest('invalid work order id');
      }
      const wo = await repo.findById(id);
      if (!wo) {
        throw ApiError.notFound('work_order', id);
      }
      return wo;
    },
  };
}

export function createRetrieveWorkOrdersByClientUseCase(
  repo: WorkOrderRepository = createWorkOrderRepository(),
) {
  return {
    async execute(clientId: number): Promise<WorkOrderModel[]> {
      if (!Number.isInteger(clientId) || clientId <= 0) {
        throw ApiError.badRequest('invalid client id');
      }
      return repo.findByClientId(clientId);
    },
  };
}

export function createRetrieveLogisticByDateUseCase(
  repo: WorkOrderRepository = createWorkOrderRepository(),
) {
  return {
    async execute(rawDate: string): Promise<LogisticItemModel[]> {
      const sqlDate = parseOptionalDateOrThrow(rawDate, 'date');
      if (!sqlDate) {
        throw ApiError.badRequest('date query parameter is required');
      }
      return repo.findLogisticByDate(sqlDate);
    },
  };
}

export function createCreateWorkOrderUseCase(deps?: {
  repo?: WorkOrderRepository;
  retrieveClientById?: ReturnType<typeof createRetrieveClientByIdUseCase>;
  retrieveEquipmentById?: ReturnType<typeof createRetrieveEquipmentByIdUseCase>;
  saveHistory?: ReturnType<typeof createSaveHistoryUseCase>;
}) {
  const repo = deps?.repo ?? createWorkOrderRepository();
  const retrieveClientById = deps?.retrieveClientById ?? createRetrieveClientByIdUseCase();
  const retrieveEquipmentById = deps?.retrieveEquipmentById ?? createRetrieveEquipmentByIdUseCase();
  const saveHistory = deps?.saveHistory ?? createSaveHistoryUseCase();

  return {
    async execute(input: CreateWorkOrderInput): Promise<WorkOrderModel> {
      if (!Number.isInteger(input.clientId) || input.clientId <= 0) {
        throw ApiError.badRequest('client id must be greater than zero');
      }
      if (!isValidWorkOrderStatus(input.lastStatus)) {
        throw ApiError.badRequest('invalid work order status');
      }
      if (!Number.isInteger(input.equipmentId) || input.equipmentId < 0) {
        throw ApiError.badRequest('equipment id must be greater than or equal to zero');
      }
      if (input.finalAmount !== null && input.finalAmount < 0) {
        throw ApiError.badRequest('final amount must be greater than or equal to zero');
      }

      // Strict UseCase orchestration: validate client & equipment through their domain usecases
      await retrieveClientById.execute(input.clientId);
      await retrieveEquipmentById.execute(input.equipmentId);

      const admissionDate = parseOptionalDateOrThrow(input.admissionDate, 'admission_date');
      const deliverDate = parseOptionalDateOrThrow(input.deliverDate, 'deliver_date');
      const dateChange = parseOptionalDateOrThrow(input.dateChange, 'date_change');

      const transition = applyWorkOrderStatusTransition(
        {
          lastStatus: input.lastStatus,
          deliverDate,
          warranty: input.warranty,
          finalAmount: input.finalAmount,
        },
        dateChange,
      );

      const now = new Date();
      const created = await repo.createAtomic({
        insertTime: now,
        clientId: input.clientId,
        admissionDate,
        equipmentId: input.equipmentId,
        brand: input.brand,
        model: input.model,
        serialNumber: input.serialNumber,
        failure: input.failure,
        lastStatus: input.lastStatus,
        lastObservation: input.lastObservation,
        deliverDate: transition.deliverDate,
        warranty: transition.warranty,
        finalAmount: transition.finalAmount,
        approximateAmount: input.approximateAmount,
        isPickup: input.isPickup,
        pickedUp: input.pickedUp,
        isDelivery: input.isDelivery,
        delivered: input.delivered,
      });

      await saveHistory.execute({
        workOrderId: created.id,
        dateStatus: now,
        statusId: created.last_status,
        observation: created.last_observation,
      });

      return created;
    },
  };
}

export function createUpdateWorkOrderUseCase(deps?: {
  repo?: WorkOrderRepository;
  retrieveEquipmentById?: ReturnType<typeof createRetrieveEquipmentByIdUseCase>;
  saveHistory?: ReturnType<typeof createSaveHistoryUseCase>;
}) {
  const repo = deps?.repo ?? createWorkOrderRepository();
  const retrieveEquipmentById = deps?.retrieveEquipmentById ?? createRetrieveEquipmentByIdUseCase();
  const saveHistory = deps?.saveHistory ?? createSaveHistoryUseCase();

  return {
    async execute(input: UpdateWorkOrderInput): Promise<number> {
      if (!Number.isInteger(input.id) || input.id <= 0) {
        throw ApiError.badRequest('work order id must be greater than zero');
      }
      if (!isValidWorkOrderStatus(input.lastStatus)) {
        throw ApiError.badRequest('invalid work order status');
      }
      if (!Number.isInteger(input.equipmentId) || input.equipmentId < 0) {
        throw ApiError.badRequest('equipment id must be greater than or equal to zero');
      }
      if (input.finalAmount !== null && input.finalAmount < 0) {
        throw ApiError.badRequest('final amount must be greater than or equal to zero');
      }

      const existing = await repo.findById(input.id);
      if (!existing) {
        throw ApiError.notFound('work_order', input.id);
      }

      await retrieveEquipmentById.execute(input.equipmentId);

      const admissionDate = parseOptionalDateOrThrow(input.admissionDate, 'admission_date');
      const deliverDate = parseOptionalDateOrThrow(input.deliverDate, 'deliver_date');
      const dateChange = parseOptionalDateOrThrow(input.dateChange, 'date_change');

      const transition = applyWorkOrderStatusTransition(
        {
          lastStatus: input.lastStatus,
          deliverDate,
          warranty: input.warranty,
          finalAmount: input.finalAmount,
        },
        dateChange,
      );

      const affected = await repo.update(input.id, {
        admissionDate,
        equipmentId: input.equipmentId,
        brand: input.brand,
        model: input.model,
        serialNumber: input.serialNumber,
        failure: input.failure,
        lastStatus: input.lastStatus,
        lastObservation: input.lastObservation,
        deliverDate: transition.deliverDate,
        warranty: transition.warranty,
        finalAmount: transition.finalAmount,
        approximateAmount: input.approximateAmount,
        isPickup: input.isPickup,
        pickedUp: input.pickedUp,
        isDelivery: input.isDelivery,
        delivered: input.delivered,
      });

      await saveHistory.execute({
        workOrderId: input.id,
        dateStatus: dateChange ? sqlDateToTimestamp(dateChange) : new Date(),
        statusId: input.lastStatus,
        observation: input.lastObservation,
      });

      return affected;
    },
  };
}

export function createDeleteWorkOrderUseCase(
  repo: WorkOrderRepository = createWorkOrderRepository(),
) {
  return {
    async execute(id: number): Promise<number> {
      if (!Number.isInteger(id) || id <= 0) {
        throw ApiError.badRequest('invalid work order id');
      }
      const affected = await repo.softDelete(id);
      if (affected === 0) {
        throw ApiError.notFound('work_order', id);
      }
      return affected;
    },
  };
}

export function createRetrieveDeliveredTotalByYearUseCase(
  repo: WorkOrderRepository = createWorkOrderRepository(),
) {
  return {
    async execute(year: number): Promise<number> {
      return repo.sumDeliveredByYear(year);
    },
  };
}

export function createRetrieveDeliveredTotalByMonthUseCase(
  repo: WorkOrderRepository = createWorkOrderRepository(),
) {
  return {
    async execute(month: number, year: number): Promise<number> {
      return repo.sumDeliveredByMonth(month, year);
    },
  };
}

export function createRetrieveDeliveredByMonthUseCase(
  repo: WorkOrderRepository = createWorkOrderRepository(),
) {
  return {
    async execute(month: number, year: number): Promise<WorkOrderModel[]> {
      return repo.findDeliveredByMonth(month, year);
    },
  };
}
