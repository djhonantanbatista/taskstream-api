import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Project } from './project.entity';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private readonly projectsRepository: Repository<Project>,
    private readonly redisService: RedisService,
  ) {}

  async create(ownerId: string, dto: CreateProjectDto): Promise<Project> {
    const project = this.projectsRepository.create({
      ...dto,
      ownerId,
    });
    const saved = await this.projectsRepository.save(project);
    await this.redisService.del(`projects:owner:${ownerId}`);
    return saved;
  }

  async findAllForOwner(ownerId: string): Promise<Project[]> {
    const cacheKey = `projects:owner:${ownerId}`;
    const cached = await this.redisService.get<Project[]>(cacheKey);
    if (cached) return cached;

    const projects = await this.projectsRepository.find({
      where: { ownerId },
      order: { createdAt: 'DESC' },
    });
    await this.redisService.set(cacheKey, projects);
    return projects;
  }

  async findOneForOwner(ownerId: string, id: string): Promise<Project> {
    const project = await this.projectsRepository.findOne({
      where: { id, ownerId },
    });
    if (!project) {
      throw new NotFoundException(`Project with ID "${id}" not found`);
    }
    return project;
  }

  async update(
    ownerId: string,
    id: string,
    dto: UpdateProjectDto,
  ): Promise<Project> {
    const project = await this.findOneForOwner(ownerId, id);
    Object.assign(project, dto);
    const saved = await this.projectsRepository.save(project);
    await this.redisService.del(`projects:owner:${ownerId}`);
    return saved;
  }

  async remove(ownerId: string, id: string): Promise<void> {
    const project = await this.findOneForOwner(ownerId, id);
    await this.projectsRepository.remove(project);
    await this.redisService.del(`projects:owner:${ownerId}`);
  }

  async assertOwnership(ownerId: string, projectId: string): Promise<Project> {
    return this.findOneForOwner(ownerId, projectId);
  }
}
