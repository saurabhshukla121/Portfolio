import type { IconType } from 'react-icons';
import { FaAws, FaJava } from 'react-icons/fa6';
import {
  SiApachekafka,
  SiAstro,
  SiClerk,
  SiCss,
  SiDocker,
  SiElasticstack,
  SiExpress,
  SiFigma,
  SiFirebase,
  SiGit,
  SiHtml5,
  SiJavascript,
  SiJenkins,
  SiMongodb,
  SiNetlify,
  SiNextdotjs,
  SiNodedotjs,
  SiPostgresql,
  SiPostman,
  SiPrisma,
  SiRabbitmq,
  SiReact,
  SiRedis,
  SiShadcnui,
  SiSpringboot,
  SiThreedotjs,
  SiTypescript,
  SiVercel,
  SiVuedotjs,
} from 'react-icons/si';

export interface TechItem {
  name: string;
  icon?: IconType;
  monogram?: string;
  color: string;
}

export interface TechCategoryConfig {
  title: string;
  items: readonly TechItem[];
}

export const techStack = [
  {
    title: 'Languages',
    items: [
      { name: 'Java', icon: FaJava, color: '#f89820' },
      { name: 'JavaScript', icon: SiJavascript, color: '#f7df1e' },
      { name: 'TypeScript', icon: SiTypescript, color: '#3178c6' },
      { name: 'HTML', icon: SiHtml5, color: '#e34f26' },
      { name: 'CSS', icon: SiCss, color: '#663399' },
      { name: 'PostgreSQL', icon: SiPostgresql, color: '#4169e1' },
      { name: 'MongoDB', icon: SiMongodb, color: '#47a248' },
      { name: 'Redis', icon: SiRedis, color: '#ff4438' },
    ],
  },
  {
    title: 'Frontend',
    items: [
      { name: 'React', icon: SiReact, color: '#61dafb' },
      { name: 'Next.js', icon: SiNextdotjs, color: '#ffffff' },
      { name: 'Three.js', icon: SiThreedotjs, color: '#ffffff' },
      { name: 'Astro', icon: SiAstro, color: '#ff5d01' },
      { name: 'Vue', icon: SiVuedotjs, color: '#4fc08d' },
      { name: 'ShadCN', icon: SiShadcnui, color: '#ffffff' },
    ],
  },
  {
    title: 'Backend',
    items: [
      { name: 'Spring Boot', icon: SiSpringboot, color: '#6db33f' },
      { name: 'Node.js', icon: SiNodedotjs, color: '#5fa04e' },
      { name: 'Express', icon: SiExpress, color: '#ffffff' },
      { name: 'Apache Kafka', icon: SiApachekafka, color: '#ffffff' },
      { name: 'RabbitMQ', icon: SiRabbitmq, color: '#ff6600' },
    ],
  },
  {
    title: 'DevOps',
    items: [
      { name: 'AWS', icon: FaAws, color: '#ff9900' },
      { name: 'Jenkins', icon: SiJenkins, color: '#d24939' },
      { name: 'Docker', icon: SiDocker, color: '#2496ed' },
      { name: 'Vercel', icon: SiVercel, color: '#ffffff' },
      { name: 'Netlify', icon: SiNetlify, color: '#00c7b7' },
    ],
  },
  {
    title: 'Tools',
    items: [
      { name: 'Git', icon: SiGit, color: '#f05032' },
      { name: 'Figma', icon: SiFigma, color: '#f24e1e' },
      { name: 'Postman', icon: SiPostman, color: '#ff6c37' },
      { name: 'Firebase', icon: SiFirebase, color: '#ffca28' },
      { name: 'Prisma', icon: SiPrisma, color: '#5a67d8' },
      { name: 'Clerk', icon: SiClerk, color: '#6c47ff' },
      { name: 'ELK', icon: SiElasticstack, color: '#00bfb3' },
      { name: 'AppDynamics', monogram: 'AD', color: '#5bbad5' },
    ],
  },
] as const satisfies readonly TechCategoryConfig[];
