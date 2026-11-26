import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from 'typeorm';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { BaseEntity } from '../shared/entity/base.entity';
import { User } from '../users/user.entity';
import { Task } from '../tasks/task.entity';

@Entity('projects')
export class Project extends BaseEntity {
  @ApiProperty({ example: 'Portfolio Demo' })
  @Column()
  name: string;

  @ApiPropertyOptional({ example: 'Public demo board for TaskStream' })
  @Column({ nullable: true })
  description: string | null;

  @Column({ name: 'owner_id', type: 'uuid' })
  ownerId: string;

  @ManyToOne(() => User, (user) => user.projects, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'owner_id' })
  owner?: User;

  @OneToMany(() => Task, (task) => task.project)
  tasks?: Task[];
}
