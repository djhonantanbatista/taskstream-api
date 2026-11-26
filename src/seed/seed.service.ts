import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { Project } from '../projects/project.entity';
import { Task } from '../tasks/task.entity';
import { TaskStatus } from '../tasks/task.enum';
import { TaskPriority } from '../tasks/task-priority.enum';

@Injectable()
export class SeedService implements OnModuleInit {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
    @InjectRepository(Project)
    private readonly projectsRepository: Repository<Project>,
    @InjectRepository(Task)
    private readonly tasksRepository: Repository<Task>,
  ) {}

  async onModuleInit(): Promise<void> {
    const shouldSeed =
      this.configService.get<string>('SEED_DEMO', 'true') === 'true';
    if (!shouldSeed) return;

    const email = this.configService.get<string>(
      'DEMO_EMAIL',
      'demo@taskstream.dev',
    );
    const existing = await this.usersRepository.findOne({ where: { email } });
    if (existing) {
      this.logger.log(`Demo user already present (${email})`);
      return;
    }

    const password = this.configService.get<string>(
      'DEMO_PASSWORD',
      'demo1234',
    );
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await this.usersRepository.save(
      this.usersRepository.create({
        email,
        name: 'Demo User',
        passwordHash,
      }),
    );

    const project = await this.projectsRepository.save(
      this.projectsRepository.create({
        name: 'Portfolio Demo',
        description: 'Sample board showcasing TaskStream for recruiters',
        ownerId: user.id,
      }),
    );

    await this.tasksRepository.save([
      this.tasksRepository.create({
        title: 'Explore Swagger docs',
        description: 'Open /api and try authenticated endpoints',
        status: TaskStatus.DONE,
        priority: TaskPriority.HIGH,
        projectId: project.id,
      }),
      this.tasksRepository.create({
        title: 'Subscribe to SSE stream',
        description: 'GET /tasks/events and watch live updates',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.MEDIUM,
        projectId: project.id,
      }),
      this.tasksRepository.create({
        title: 'Inspect audit logs',
        description: 'Mutate a task then GET /audit-logs',
        status: TaskStatus.PENDING,
        priority: TaskPriority.LOW,
        projectId: project.id,
      }),
    ]);

    this.logger.log(
      `Seeded demo account ${email} / ${password} with sample project`,
    );
  }
}
