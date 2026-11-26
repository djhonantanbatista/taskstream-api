import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException } from '@nestjs/common';
import { RedisService } from '../redis/redis.service';
import { TasksService } from './tasks.service';
import { EventsService } from '../events/events.service';
import { ProjectsService } from '../projects/projects.service';
import { Task } from './task.entity';
import { TaskStatus } from './task.enum';
import { TaskPriority } from './task-priority.enum';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

describe('TasksService', () => {
  let service: TasksService;
  let mockRepository: any;
  let mockRedisService: any;
  let mockEventsService: EventsService;
  let mockProjectsService: any;

  const ownerId = 'owner-uuid';
  const projectId = 'project-uuid';

  beforeEach(async () => {
    mockRepository = {
      create: jest.fn(),
      save: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
      createQueryBuilder: jest.fn(),
    };

    mockRedisService = {
      del: jest.fn(),
      get: jest.fn().mockResolvedValue(null),
      set: jest.fn(),
    };

    mockProjectsService = {
      assertOwnership: jest.fn().mockResolvedValue({ id: projectId }),
    };

    mockEventsService = new EventsService();
    mockEventsService.emit = jest.fn();
    mockEventsService.subscribe = jest.fn();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TasksService,
        { provide: getRepositoryToken(Task), useValue: mockRepository },
        { provide: RedisService, useValue: mockRedisService },
        { provide: EventsService, useValue: mockEventsService },
        { provide: ProjectsService, useValue: mockProjectsService },
      ],
    }).compile();

    service = module.get<TasksService>(TasksService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a task, bump cache version and emit event', async () => {
      const createTaskDto: CreateTaskDto = {
        title: 'Test Task',
        description: 'Test Description',
        projectId,
      };

      const savedTask = {
        id: 'some-uuid',
        ...createTaskDto,
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRepository.create.mockReturnValue(savedTask);
      mockRepository.save.mockResolvedValue(savedTask);

      const result = await service.create(ownerId, createTaskDto);

      expect(mockProjectsService.assertOwnership).toHaveBeenCalledWith(
        ownerId,
        projectId,
      );
      expect(mockRepository.create).toHaveBeenCalledWith(createTaskDto);
      expect(mockRepository.save).toHaveBeenCalledWith(savedTask);
      expect(mockRedisService.set).toHaveBeenCalled();
      expect(mockEventsService.emit).toHaveBeenCalledWith({
        type: 'task_created',
        payload: savedTask,
      });
      expect(result).toEqual(savedTask);
    });
  });

  describe('findOne', () => {
    it('should return a single task', async () => {
      const task = {
        id: 'some-uuid',
        title: 'Test Task',
        projectId,
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
      };

      const qb = {
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(task),
      };
      mockRepository.createQueryBuilder.mockReturnValue(qb);

      const result = await service.findOne(ownerId, 'some-uuid');

      expect(result).toEqual(task);
    });

    it('should throw NotFoundException when missing', async () => {
      const qb = {
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };
      mockRepository.createQueryBuilder.mockReturnValue(qb);

      await expect(service.findOne(ownerId, 'missing')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('should update a task and emit event', async () => {
      const updateTaskDto: UpdateTaskDto = {
        title: 'Updated Task',
        status: TaskStatus.IN_PROGRESS,
      };

      const existingTask = {
        id: 'some-uuid',
        title: 'Test Task',
        description: 'Test Description',
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
        projectId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const qb = {
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(existingTask),
      };
      mockRepository.createQueryBuilder.mockReturnValue(qb);
      mockRepository.save.mockImplementation(async (t: Task) => t);

      const result = await service.update(ownerId, 'some-uuid', updateTaskDto);

      expect(mockEventsService.emit).toHaveBeenCalledWith({
        type: 'task_updated',
        payload: expect.objectContaining({ title: 'Updated Task' }),
      });
      expect(result.title).toBe('Updated Task');
    });
  });

  describe('remove', () => {
    it('should remove a task and emit event', async () => {
      const existingTask = {
        id: 'some-uuid',
        title: 'Test Task',
        projectId,
        status: TaskStatus.PENDING,
        priority: TaskPriority.MEDIUM,
      };

      const qb = {
        innerJoin: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(existingTask),
      };
      mockRepository.createQueryBuilder.mockReturnValue(qb);
      mockRepository.remove.mockResolvedValue(undefined);

      await service.remove(ownerId, 'some-uuid');

      expect(mockRepository.remove).toHaveBeenCalledWith(existingTask);
      expect(mockEventsService.emit).toHaveBeenCalledWith({
        type: 'task_deleted',
        payload: { id: 'some-uuid' },
      });
    });
  });

  describe('subscribeToEvents', () => {
    it('should return an observable from eventsService', () => {
      const { of } = require('rxjs');
      const mockObservable = of({ type: 'task_created', payload: {} });
      mockEventsService.subscribe = jest.fn().mockReturnValue(mockObservable);

      const result = service.subscribeToEvents();

      expect(mockEventsService.subscribe).toHaveBeenCalled();
      expect(result).toEqual(mockObservable);
    });
  });
});
