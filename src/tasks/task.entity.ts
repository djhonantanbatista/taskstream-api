import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { BaseEntity } from '../shared/entity/base.entity';
import { TaskStatus } from './task.enum';
import { Project } from '../projects/project.entity';
import { TaskPriority } from './task-priority.enum';

@Entity('tasks')
export class Task extends BaseEntity {
  @ApiProperty({
    example: 'Implement login page',
    description: 'Title of the task',
  })
  @Column()
  title: string;

  @ApiPropertyOptional({
    example: 'Create the login page with email and password fields',
    description: 'Detailed description',
  })
  @Column({ nullable: true })
  description: string | null;

  @ApiProperty({
    enum: TaskStatus,
    example: TaskStatus.PENDING,
    description: 'Current task status',
  })
  @Column({
    type: 'enum',
    enum: TaskStatus,
    default: TaskStatus.PENDING,
  })
  status: TaskStatus;

  @ApiProperty({
    enum: TaskPriority,
    example: TaskPriority.MEDIUM,
    description: 'Task priority',
  })
  @Column({
    type: 'enum',
    enum: TaskPriority,
    default: TaskPriority.MEDIUM,
  })
  priority: TaskPriority;

  @ApiProperty({
    example: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    description: 'Project UUID this task belongs to',
  })
  @Column({ name: 'project_id', type: 'uuid' })
  projectId: string;

  @ManyToOne(() => Project, (project) => project.tasks, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'project_id' })
  project?: Project;
}
