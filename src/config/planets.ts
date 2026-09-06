export type PlanetConfig = {
  id: string;
  name: string;
  color: string;
  icon: string; // We'll use simple text/emoji for the decal or billboard
  mass: number;
  radius: number;
  initialRadius: number; // Distance from center
  eccentricity: number; // For elliptical orbit shape
  orbitalTilt: number; // Tilt of the orbit in radians
  speed: number;
};

export const PLANETS: PlanetConfig[] = [
  { id: 'java', name: 'Java', color: '#f89820', icon: '☕', mass: 1, radius: 0.4, initialRadius: 3, eccentricity: 0.1, orbitalTilt: 0.1, speed: 0.02 },
  { id: 'js', name: 'JavaScript', color: '#f7df1e', icon: 'JS', mass: 0.8, radius: 0.3, initialRadius: 4, eccentricity: 0.15, orbitalTilt: -0.2, speed: 0.025 },
  { id: 'ts', name: 'TypeScript', color: '#3178c6', icon: 'TS', mass: 0.8, radius: 0.3, initialRadius: 4.5, eccentricity: 0.12, orbitalTilt: 0.15, speed: 0.022 },
  { id: 'react', name: 'React', color: '#61dafb', icon: '⚛', mass: 1.2, radius: 0.5, initialRadius: 5.5, eccentricity: 0.05, orbitalTilt: -0.1, speed: 0.018 },
  { id: 'node', name: 'Node.js', color: '#339933', icon: '⬢', mass: 1.1, radius: 0.45, initialRadius: 6.5, eccentricity: 0.2, orbitalTilt: 0.25, speed: 0.015 },
  { id: 'aws', name: 'AWS', color: '#ff9900', icon: '☁', mass: 1.5, radius: 0.6, initialRadius: 8, eccentricity: 0.08, orbitalTilt: -0.15, speed: 0.012 },
  { id: 'git', name: 'Git', color: '#f05032', icon: 'G', mass: 0.6, radius: 0.25, initialRadius: 2.5, eccentricity: 0.25, orbitalTilt: 0.3, speed: 0.035 },
  { id: 'jenkins', name: 'Jenkins', color: '#d33833', icon: 'J', mass: 0.9, radius: 0.35, initialRadius: 7.2, eccentricity: 0.1, orbitalTilt: -0.05, speed: 0.014 },
  { id: 'pg', name: 'PostgreSQL', color: '#336791', icon: '🐘', mass: 1.3, radius: 0.55, initialRadius: 9, eccentricity: 0.18, orbitalTilt: 0.2, speed: 0.01 },
  { id: 'mongo', name: 'MongoDB', color: '#47a248', icon: '🍃', mass: 1.1, radius: 0.45, initialRadius: 10, eccentricity: 0.11, orbitalTilt: -0.25, speed: 0.009 },
  { id: 'firebase', name: 'Firebase', color: '#ffca28', icon: '🔥', mass: 0.7, radius: 0.3, initialRadius: 11, eccentricity: 0.3, orbitalTilt: 0.1, speed: 0.008 },
];
