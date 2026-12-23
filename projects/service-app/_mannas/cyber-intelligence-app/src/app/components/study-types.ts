export interface StudyLink {
  title: string;
  url: string;
  note?: string;
}

export interface LinkGroup {
  title: string;
  links: StudyLink[];
}

export type LabLevel = 'Apprentice' | 'Practitioner';

export interface Lab {
  title: string;
  level: LabLevel;
}

export interface LabGroup {
  title: string;
  labs: Lab[];
}

export const countLabs = (groups: LabGroup[]): number => groups.reduce((sum, group) => sum + group.labs.length, 0);
