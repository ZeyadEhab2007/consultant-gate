import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';

import { ConsultantsController } from './consultants.controller';
import { ConsultantsService } from './consultants.service';

describe('ConsultantsController (HTTP, no database)', () => {
  let app: INestApplication<App>;

  const consultantsService = {
    findPublished: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ConsultantsController],
      providers: [
        { provide: ConsultantsService, useValue: consultantsService },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
    consultantsService.findPublished.mockResolvedValue({
      status: 'ok',
      data: [],
    });
  });

  it('lists all consultants when no filter is given', async () => {
    await request(app.getHttpServer())
      .get('/api/consultants')
      .expect(200, { status: 'ok', data: [] });

    expect(consultantsService.findPublished).toHaveBeenCalledWith({});
  });

  it('passes a valid specialty slug to the service', async () => {
    await request(app.getHttpServer())
      .get('/api/consultants?specialty=web-development')
      .expect(200);

    expect(consultantsService.findPublished).toHaveBeenCalledWith({
      specialtySlug: 'web-development',
    });
  });

  it.each([
    '?specialty=',
    '?specialty=Web%20Development',
    '?specialty=a&specialty=b',
    '?specialty[]=a',
    '?speciality=web-development',
  ])('rejects %s with 400 before reaching the service', async (query) => {
    await request(app.getHttpServer())
      .get(`/api/consultants${query}`)
      .expect(400);

    expect(consultantsService.findPublished).not.toHaveBeenCalled();
  });
});
