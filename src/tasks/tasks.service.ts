import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Observable } from 'rxjs';
import { RedisService } from '../redis/redis.service';
import { EventsService } from '../events/events.service';
import { ProjectsService } from '../projects/projects.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { QueryTasksDto } from './dto/query-tasks.dto';
import { Task } from './task.entity';
import { TaskEvent } from '../events/events.interface';

export type PaginatedTasks = {
  data: Task[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly tasksRepository: Repository<Task>,
    private readonly redisService: RedisService,
    private readonly eventsService: EventsService,
    private readonly projectsService: ProjectsService,
  ) {}

  subscribeToEvents(): Observable<TaskEvent> {
    return this.eventsService.subscribe();
  }

  async create(ownerId: string, createTaskDto: CreateTaskDto): Promise<Task> {
    await this.projectsService.assertOwnership(
      ownerId,
      createTaskDto.projectId,
    );

    const task = this.tasksRepository.create(createTaskDto);
    await this.tasksRepository.save(task);
    await this.bumpCacheVersion(ownerId);
    this.eventsService.emit({
      type: 'task_created',
      payload: task,
    });
    return task;
  }

  async findAll(
    ownerId: string,
    query: QueryTasksDto,
  ): Promise<PaginatedTasks> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const version =
      (await this.redisService.get<string>(`tasks:ver:${ownerId}`)) ?? '0';
    const cacheKey = `tasks:list:${ownerId}:v${version}:${JSON.stringify(query)}`;

    const cached = await this.redisService.get<PaginatedTasks>(cacheKey);
    if (cached) return cached;

    const qb = this.tasksRepository
      .createQueryBuilder('task')
      .innerJoin('task.project', 'project')
      .where('project.owner_id = :ownerId', { ownerId });

    if (query.projectId) {
      qb.andWhere('task.project_id = :projectId', {
        projectId: query.projectId,
      });
    }
    if (query.status) {
      qb.andWhere('task.status = :status', { status: query.status });
    }
    if (query.priority) {
      qb.andWhere('task.priority = :priority', { priority: query.priority });
    }
    if (query.search) {
      qb.andWhere(
        '(task.title ILIKE :search OR task.description ILIKE :search)',
        { search: `%${query.search}%` },
      );
    }

    qb.orderBy('task.created_at', 'DESC')
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    const result: PaginatedTasks = {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 0,
      },
    };

    await this.redisService.set(cacheKey, result);
    return result;
  }

  async findOne(ownerId: string, id: string): Promise<Task> {
    const task = await this.tasksRepository
      .createQueryBuilder('task')
      .innerJoin('task.project', 'project')
      .where('task.id = :id', { id })
      .andWhere('project.owner_id = :ownerId', { ownerId })
      .getOne();

    if (!task) {
      throw new NotFoundException(`Task with ID "${id}" not found`);
    }
    return task;
  }

  async update(
    ownerId: string,
    id: string,
    updateTaskDto: UpdateTaskDto,
  ): Promise<Task> {
    const task = await this.findOne(ownerId, id);
    Object.assign(task, updateTaskDto);
    await this.tasksRepository.save(task);
    await this.bumpCacheVersion(ownerId);
    this.eventsService.emit({
      type: 'task_updated',
      payload: task,
    });
    return task;
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const task = await this.findOne(ownerId, id);
    await this.tasksRepository.remove(task);
    await this.bumpCacheVersion(ownerId);
    this.eventsService.emit({
      type: 'task_deleted',
      payload: { id },
    });
  }

  private async bumpCacheVersion(ownerId: string): Promise<void> {
    const key = `tasks:ver:${ownerId}`;
    const current = (await this.redisService.get<string>(key)) ?? '0';
    const next = String(Number(current) + 1);
    await this.redisService.set(key, next, 60 * 60 * 24);
  }
}
