import { Test, TestingModule } from '@nestjs/testing';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskStatus } from './task.enum';
import { User } from '../users/user.entity';

describe('TasksController', () => {
  let controller: TasksController;
  let mockTasksService: any;

  const user = { id: 'owner-uuid', email: 'demo@taskstream.dev' } as User;

  beforeEach(async () => {
    mockTasksService = {
      create: jest.fn(),
      findAll: jest.fn(),
      findOne: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
      subscribeToEvents: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TasksController],
      providers: [{ provide: TasksService, useValue: mockTasksService }],
    }).compile();

    controller = module.get<TasksController>(TasksController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a task', async () => {
      const createTaskDto: CreateTaskDto = {
        title: 'Test Task',
        description: 'Test Description',
        projectId: 'project-uuid',
      };

      const createdTask = {
        id: 'some-uuid',
        ...createTaskDto,
        status: TaskStatus.PENDING,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockTasksService.create.mockResolvedValue(createdTask);

      const result = await controller.create(user, createTaskDto);

      expect(mockTasksService.create).toHaveBeenCalledWith(
        user.id,
        createTaskDto,
      );
      expect(result).toEqual(createdTask);
    });
  });

  describe('findAll', () => {
    it('should return paginated tasks', async () => {
      const payload = {
        data: [],
        meta: { total: 0, page: 1, limit: 20, totalPages: 0 },
      };
      mockTasksService.findAll.mockResolvedValue(payload);

      const result = await controller.findAll(user, { page: 1, limit: 20 });

      expect(mockTasksService.findAll).toHaveBeenCalledWith(user.id, {
        page: 1,
        limit: 20,
      });
      expect(result).toEqual(payload);
    });
  });

  describe('findOne', () => {
    it('should return a single task', async () => {
      const task = { id: 'some-uuid', title: 'Test Task' };
      mockTasksService.findOne.mockResolvedValue(task);

      const result = await controller.findOne(user, 'some-uuid');

      expect(mockTasksService.findOne).toHaveBeenCalledWith(
        user.id,
        'some-uuid',
      );
      expect(result).toEqual(task);
    });
  });

  describe('update', () => {
    it('should update a task', async () => {
      const updateTaskDto: UpdateTaskDto = {
        title: 'Updated Task',
        status: TaskStatus.IN_PROGRESS,
      };
      const updatedTask = { id: 'some-uuid', ...updateTaskDto };
      mockTasksService.update.mockResolvedValue(updatedTask);

      const result = await controller.update(user, 'some-uuid', updateTaskDto);

      expect(mockTasksService.update).toHaveBeenCalledWith(
        user.id,
        'some-uuid',
        updateTaskDto,
      );
      expect(result).toEqual(updatedTask);
    });
  });

  describe('remove', () => {
    it('should remove a task', async () => {
      mockTasksService.remove.mockResolvedValue(undefined);

      await controller.remove(user, 'some-uuid');

      expect(mockTasksService.remove).toHaveBeenCalledWith(
        user.id,
        'some-uuid',
      );
    });
  });

  describe('events', () => {
    it('should return an observable of MessageEvent', (done) => {
      const { of } = require('rxjs');
      const mockEvent = { type: 'task_created', payload: { id: 'some-uuid' } };
      mockTasksService.subscribeToEvents.mockReturnValue(of(mockEvent));

      const result = controller.events();

      result.subscribe((messageEvent: any) => {
        expect(messageEvent).toEqual({ data: mockEvent });
        done();
      });
    });
  });
});
