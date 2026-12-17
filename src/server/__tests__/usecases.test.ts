import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClientModel, ExpensePaymentModel, WorkOrderModel } from '../domain/models';
import { WorkOrderStatus } from '../domain/work-order-status';
import { ApiError } from '../errors/api-error';
import type { CatalogRepository } from '../repositories/catalog-repository';
import type { ClientRepository } from '../repositories/client-repository';
import type { ExpensePaymentRepository } from '../repositories/expense-payment-repository';
import type { UserRepository } from '../repositories/user-repository';
import type { WorkOrderRepository } from '../repositories/work-order-repository';
import { hashPassword } from '../security/password';
import { createLoginUserUseCase } from '../usecases/auth-usecases';
import {
  createRetrieveEquipmentByIdUseCase,
  createSaveHistoryUseCase,
} from '../usecases/catalog-usecases';
import { createRetrieveClientByIdUseCase } from '../usecases/client-usecases';
import {
  createCreateExpensePaymentUseCase,
  createRetrieveExpensesByMonthUseCase,
  createRetrieveExpensesTotalByMonthUseCase,
  createRetrieveExpensesTotalByYearUseCase,
} from '../usecases/expense-payment-usecases';
import {
  createRetrieveAnnualBalanceUseCase,
  createRetrieveMonthlyBalanceUseCase,
  createRetrieveMonthlyMovementsUseCase,
} from '../usecases/finance-usecases';
import {
  createCreateWorkOrderUseCase,
  createRetrieveDeliveredByMonthUseCase,
  createRetrieveDeliveredTotalByMonthUseCase,
  createRetrieveDeliveredTotalByYearUseCase,
  createUpdateWorkOrderUseCase,
} from '../usecases/work-order-usecases';

function makeWorkOrder(overrides: Partial<WorkOrderModel> = {}): WorkOrderModel {
  return {
    id: 1,
    insert_time: '2026-05-01T10:00:00.000Z',
    code: 'EBSAS301',
    client_id: 10,
    client_name: 'Juan Perez',
    admission_date: '01/05/2026',
    equipment_id: 0,
    brand: 'Samsung',
    model: 'UN43',
    serial_number: null,
    failure: 'No enciende',
    last_status: WorkOrderStatus.Generated,
    last_observation: 'Ingreso inicial',
    deliver_date: null,
    warranty: null,
    final_amount: null,
    cancel: false,
    approximate_amount: '$ 50000',
    is_pickup: true,
    picked_up: false,
    is_delivery: true,
    delivered: false,
    ...overrides,
  };
}

describe('UseCases orchestration & business rules', () => {
  beforeEach(() => {
    process.env.JWT_SECRET = 'test-only-super-secret-hmac-key-32-chars-minimum';
    process.env.JWT_TTL = '1h';
  });

  it('authenticates active users and prevents username enumeration on LoginUser', async () => {
    const hashed = await hashPassword('Secreta#2026');
    const mockUserRepo: UserRepository = {
      findActiveByUsername: vi.fn(async (username: string) =>
        username === 'guillermo'
          ? {
              id: 2,
              username: 'guillermo',
              fullname: 'Guillermo Medela',
              email: 'guillermo@elecbuenosaires.com.ar',
              hashPassword: hashed,
            }
          : null,
      ),
      findActiveById: vi.fn(),
    };

    const loginUseCase = createLoginUserUseCase(mockUserRepo);
    const okResult = await loginUseCase.execute('guillermo', 'Secreta#2026');
    expect(okResult.code).toBe(0);
    expect(okResult.token.length).toBeGreaterThan(20);

    let errUnknown: unknown;
    try {
      await loginUseCase.execute('no-existe', 'Secreta#2026');
    } catch (e) {
      errUnknown = e;
    }

    let errBadPass: unknown;
    try {
      await loginUseCase.execute('guillermo', 'incorrecta');
    } catch (e) {
      errBadPass = e;
    }

    expect(errUnknown).toBeInstanceOf(ApiError);
    expect(errBadPass).toBeInstanceOf(ApiError);
    expect((errUnknown as ApiError).message).toBe((errBadPass as ApiError).message);
    expect((errUnknown as ApiError).status).toBe(401);
  });

  it('orchestrates CreateWorkOrder supporting equipment_id = 0 (TV) and writing audit history', async () => {
    const client: ClientModel = {
      id: 10,
      name: 'Juan Perez',
      tel: '1155551111',
      tel2: null,
      mail: null,
      mail2: null,
      direction: 'Av. Siempreviva 742',
      location: 'Pacheco',
      cancel: false,
    };

    const mockClientRepo: ClientRepository = {
      findAll: vi.fn(),
      searchByName: vi.fn(),
      findById: vi.fn(async (id) => (id === 10 ? client : null)),
      create: vi.fn(),
      update: vi.fn(),
      softDelete: vi.fn(),
    };

    const saveHistorySpy = vi.fn(async (input) => ({
      id: 1,
      id_wo: input.workOrderId,
      date_status: input.dateStatus.toISOString(),
      id_status: input.statusId,
      observation: input.observation,
    }));

    const mockCatalogRepo: CatalogRepository = {
      findAllEquipments: vi.fn(),
      findEquipmentById: vi.fn(async (id) => (id === 0 ? { id: 0, title: 'TV' } : null)),
      findAllStatuses: vi.fn(),
      findAllHistory: vi.fn(),
      saveHistory: saveHistorySpy,
    };

    const createAtomicSpy = vi.fn(async () => makeWorkOrder({ id: 55, code: 'EBSAS355' }));
    const mockWoRepo = {
      createAtomic: createAtomicSpy,
    } as unknown as WorkOrderRepository;

    const createWO = createCreateWorkOrderUseCase({
      repo: mockWoRepo,
      retrieveClientById: createRetrieveClientByIdUseCase(mockClientRepo),
      retrieveEquipmentById: createRetrieveEquipmentByIdUseCase(mockCatalogRepo),
      saveHistory: createSaveHistoryUseCase(mockCatalogRepo),
    });

    const created = await createWO.execute({
      clientId: 10,
      admissionDate: '01/05/2026',
      equipmentId: 0,
      brand: 'Samsung',
      model: 'UN43',
      serialNumber: null,
      failure: 'No enciende',
      lastStatus: WorkOrderStatus.Generated,
      lastObservation: 'Ingreso inicial',
      deliverDate: '05/05/2026',
      warranty: '3',
      finalAmount: 25000,
      approximateAmount: '$ 30000',
      isPickup: true,
      pickedUp: false,
      isDelivery: true,
      delivered: false,
      dateChange: '05/05/2026',
    });

    expect(created.id).toBe(55);
    expect(createAtomicSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        deliverDate: null,
        warranty: null,
        finalAmount: null,
      }),
    );
    expect(saveHistorySpy).toHaveBeenCalledWith(
      expect.objectContaining({
        workOrderId: 55,
        statusId: WorkOrderStatus.Generated,
      }),
    );
  });

  it('clears delivery fields on UpdateWorkOrder when status changes away from Delivered', async () => {
    const updateSpy = vi.fn(async () => 1);
    const saveHistorySpy = vi.fn(async (input) => ({
      id: 2,
      id_wo: input.workOrderId,
      date_status: input.dateStatus.toISOString(),
      id_status: input.statusId,
      observation: input.observation,
    }));

    const mockWoRepo = {
      findById: vi.fn(async () => makeWorkOrder({ id: 42, last_status: WorkOrderStatus.Delivered })),
      update: updateSpy,
    } as unknown as WorkOrderRepository;

    const mockCatalogRepo = {
      findEquipmentById: vi.fn(async () => ({ id: 1, title: 'Microondas' })),
      saveHistory: saveHistorySpy,
    } as unknown as CatalogRepository;

    const updateWO = createUpdateWorkOrderUseCase({
      repo: mockWoRepo,
      retrieveEquipmentById: createRetrieveEquipmentByIdUseCase(mockCatalogRepo),
      saveHistory: createSaveHistoryUseCase(mockCatalogRepo),
    });

    const affected = await updateWO.execute({
      id: 42,
      admissionDate: '01/05/2026',
      equipmentId: 1,
      brand: 'BGH',
      model: 'QuickChef',
      serialNumber: null,
      failure: 'No calienta',
      lastStatus: WorkOrderStatus.Claim,
      lastObservation: 'Volvió en garantía',
      deliverDate: '10/05/2026',
      warranty: '6',
      finalAmount: 30000,
      approximateAmount: null,
      isPickup: false,
      pickedUp: false,
      isDelivery: false,
      delivered: false,
      dateChange: '12/05/2026',
    });

    expect(affected).toBe(1);
    expect(updateSpy).toHaveBeenCalledWith(
      42,
      expect.objectContaining({
        deliverDate: null,
        warranty: null,
        finalAmount: null,
      }),
    );
    expect(saveHistorySpy).toHaveBeenCalledTimes(1);
  });

  it('enforces authenticated userId on CreateExpensePayment', async () => {
    const mockEpRepo = {
      create: vi.fn(async (input) => ({
        id: 9,
        description: input.description,
        date: '15/05/2026',
        amount: input.amount,
        order: input.code,
        userId: input.userId,
      })),
    } as unknown as ExpensePaymentRepository;

    const createEP = createCreateExpensePaymentUseCase(mockEpRepo);

    await expect(
      createEP.execute({
        description: 'Repuesto',
        date: '2026-05-15',
        amount: 5000,
        code: 'EBSAS301',
        userId: 0,
      }),
    ).rejects.toThrow(ApiError);

    const created = await createEP.execute({
      description: 'Repuesto',
      date: '2026-05-15',
      amount: 5000,
      code: 'EBSAS301',
      userId: 3,
    });
    expect(created.userId).toBe(3);
  });

  it('computes annual/monthly balances and merges unified movements sorted DESC', async () => {
    const deliveredOrders: WorkOrderModel[] = [
      makeWorkOrder({
        id: 101,
        code: 'EBSAS401',
        deliver_date: '10/05/2026',
        failure: 'Cambio LED',
        final_amount: 80000,
        last_status: WorkOrderStatus.Delivered,
      }),
      makeWorkOrder({
        id: 102,
        code: 'EBSAS402',
        deliver_date: '20/05/2026',
        failure: 'Fuente quemada',
        final_amount: 40000,
        last_status: WorkOrderStatus.Delivered,
      }),
    ];

    const expenses: ExpensePaymentModel[] = [
      {
        id: 5,
        description: 'Compra tiras LED',
        date: '15/05/2026',
        amount: 15000.25,
        order: 'EBSAS401',
        userId: 2,
      },
    ];

    const mockWoRepo = {
      sumDeliveredByYear: vi.fn(async () => 120000),
      sumDeliveredByMonth: vi.fn(async () => 120000),
      findDeliveredByMonth: vi.fn(async () => deliveredOrders),
    } as unknown as WorkOrderRepository;

    const mockEpRepo = {
      sumByYear: vi.fn(async () => 15000.25),
      sumByMonth: vi.fn(async () => 15000.25),
      findByMonth: vi.fn(async () => expenses),
    } as unknown as ExpensePaymentRepository;

    const annualUC = createRetrieveAnnualBalanceUseCase({
      deliveredByYear: createRetrieveDeliveredTotalByYearUseCase(mockWoRepo),
      expensesByYear: createRetrieveExpensesTotalByYearUseCase(mockEpRepo),
    });
    expect(await annualUC.execute(2026)).toBe(104999.75);

    const monthlyUC = createRetrieveMonthlyBalanceUseCase({
      deliveredByMonth: createRetrieveDeliveredTotalByMonthUseCase(mockWoRepo),
      expensesByMonth: createRetrieveExpensesTotalByMonthUseCase(mockEpRepo),
    });
    expect(await monthlyUC.execute(5, 2026)).toBe(104999.75);

    const movementsUC = createRetrieveMonthlyMovementsUseCase({
      deliveredByMonth: createRetrieveDeliveredByMonthUseCase(mockWoRepo),
      expensesByMonth: createRetrieveExpensesByMonthUseCase(mockEpRepo),
    });

    const page0 = await movementsUC.execute(5, 2026, 0, 2);
    expect(page0.pagination).toEqual({ page: 0, limit: 2, total: 3 });
    expect(page0.result).toHaveLength(2);
    expect(page0.result[0].deliver_date).toBe('20/05/2026');
    expect(page0.result[1].deliver_date).toBe('15/05/2026');
    expect(page0.result[1].final_amount).toBe(-15000.25);
    expect(page0.result[1].failure).toBe('Compra tiras LED');
  });
});
