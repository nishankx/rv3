import { Category, Department, Officer, Ward } from '../types';
import { haversineDistanceMeters } from './duplicates';

export const CATEGORY_TO_DEPARTMENT_ID: Record<Category, string> = {
  'Pothole & Road Damage': 'dept-roads',
  'Garbage & Waste': 'dept-swm',
  'Streetlight Failure': 'dept-elec',
  'Water Leakage': 'dept-water',
  'Drainage & Flooding': 'dept-storm',
  'Fallen Tree / Obstruction': 'dept-roads',
  'Sewage Overflow': 'dept-water',
  'Public Safety Hazard': 'dept-elec',
};

export function findNearestWard(lat: number, lng: number, wards: Ward[]): Ward {
  let nearest = wards[0];
  let minD = Infinity;
  for (const w of wards) {
    const d = haversineDistanceMeters(lat, lng, w.center[0], w.center[1]);
    if (d < minD) {
      minD = d;
      nearest = w;
    }
  }
  return nearest;
}

export function autoAssignOfficer(params: {
  category: Category;
  wardId: string;
  departments: Department[];
  officers: Officer[];
}): { department: Department; officer: Officer } {
  const deptId = CATEGORY_TO_DEPARTMENT_ID[params.category];
  const department =
    params.departments.find((d) => d.id === deptId) ?? params.departments[0];

  const matchingOfficer =
    params.officers.find(
      (o) => o.departmentId === department.id && o.wardIds.includes(params.wardId)
    ) ??
    params.officers.find((o) => o.departmentId === department.id) ??
    params.officers[0];

  return { department, officer: matchingOfficer };
}
