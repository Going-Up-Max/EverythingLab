import type { ExperienceMeta } from '../lib/types';
import { experiences as science } from './science';
import { experiences as whatif } from './whatif';
import { experiences as body } from './body';
import { experiences as space } from './space';
import { experiences as math } from './math';
import { experiences as nature } from './nature';
import { experiences as everyday } from './everyday';
import { experiences as history } from './history';
import { experiences as visual } from './visual';
import { experiences as brain } from './brain';
import { experiences as creative } from './creative';
import { experiences as chem } from './chem';
import { experiences as tech } from './tech';
import { experiences as tools } from './tools';

/** Every experience in the site. Order = display order inside categories. */
export const allExperiences: ExperienceMeta[] = [
  ...science, ...whatif, ...body, ...space, ...math, ...nature,
  ...everyday, ...history, ...visual, ...brain, ...creative, ...chem, ...tech, ...tools,
];
