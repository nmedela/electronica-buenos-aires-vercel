import type { ClientModel, PaginatedResult } from '../domain/models';
import { ApiError } from '../errors/api-error';
import {
  createClientRepository,
  type ClientRepository,
  type SaveClientInput,
} from '../repositories/client-repository';

export function createRetrieveAllClientsUseCase(
  repo: ClientRepository = createClientRepository(),
) {
  return {
    async execute(page: number, limit: number): Promise<PaginatedResult<ClientModel>> {
      return repo.findAll(page, limit);
    },
  };
}

export function createSearchClientsByNameUseCase(
  repo: ClientRepository = createClientRepository(),
) {
  return {
    async execute(name: string, page: number, limit: number): Promise<PaginatedResult<ClientModel>> {
      const normalized = name.trim();
      if (normalized === '' || normalized.toLowerCase() === 'null') {
        return repo.findAll(page, limit);
      }
      return repo.searchByName(normalized, page, limit);
    },
  };
}

export function createRetrieveClientByIdUseCase(
  repo: ClientRepository = createClientRepository(),
) {
  return {
    async execute(id: number): Promise<ClientModel> {
      if (!Number.isInteger(id) || id <= 0) {
        throw ApiError.badRequest('invalid client id');
      }
      const client = await repo.findById(id);
      if (!client) {
        throw ApiError.notFound('client', id);
      }
      return client;
    },
  };
}

export function createCreateClientUseCase(repo: ClientRepository = createClientRepository()) {
  return {
    async execute(input: SaveClientInput): Promise<ClientModel> {
      const name = input.name.trim();
      if (!name) {
        throw ApiError.badRequest('client name is required');
      }
      return repo.create({ ...input, name });
    },
  };
}

export function createUpdateClientUseCase(repo: ClientRepository = createClientRepository()) {
  return {
    async execute(id: number, input: SaveClientInput): Promise<number> {
      if (!Number.isInteger(id) || id <= 0) {
        throw ApiError.badRequest('invalid client id');
      }
      const name = input.name.trim();
      if (!name) {
        throw ApiError.badRequest('client name is required');
      }
      const affected = await repo.update(id, { ...input, name });
      if (affected === 0) {
        throw ApiError.notFound('client', id);
      }
      return affected;
    },
  };
}

export function createDeleteClientUseCase(repo: ClientRepository = createClientRepository()) {
  return {
    async execute(id: number): Promise<number> {
      if (!Number.isInteger(id) || id <= 0) {
        throw ApiError.badRequest('invalid client id');
      }
      const affected = await repo.softDelete(id);
      if (affected === 0) {
        throw ApiError.notFound('client', id);
      }
      return affected;
    },
  };
}
