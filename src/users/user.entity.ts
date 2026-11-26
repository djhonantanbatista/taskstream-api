import { Column, Entity, OneToMany } from 'typeorm';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Exclude } from 'class-transformer';
import { BaseEntity } from '../shared/entity/base.entity';
import { Project } from '../projects/project.entity';

@Entity('users')
export class User extends BaseEntity {
  @ApiProperty({ example: 'demo@taskstream.dev' })
  @Column({ unique: true })
  email: string;

  @ApiProperty({ example: 'Demo User' })
  @Column()
  name: string;

  @Exclude()
  @Column({ name: 'password_hash' })
  passwordHash: string;

  @ApiPropertyOptional({ type: () => [Project] })
  @OneToMany(() => Project, (project) => project.owner)
  projects?: Project[];
}
