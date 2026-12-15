import 'server-only';
import { cache } from 'react';
import seed from '@seed/seed-data.json';
import { serverClient } from './supabase/server';
import type { Accreditation, Building, DataMode, Department, Facility, Fact, Institution, PlacementStat, Programme } from './types';

/**
 * Public content access. With Supabase configured, every call reads published rows through RLS.
 * Without it (local preview / first deploy), the same verified records are read from supabase/seed-data.json
 * and pages show a "bundled data" notice – never invented values.
 */
type Seed = typeof seed;
const S = seed as Seed;
const srcName = (k: string | null | undefined) => (k ? (S.sources as Record<string, string>)[k] ?? k : null);

export const dataMode = cache(async (): Promise<DataMode> => ((await serverClient()) ? 'database' : 'bundled'));

export const getInstitution = cache(async (): Promise<Institution> => {
  const db = await serverClient();
  if (db) {
    const { data, error } = await db.from('institutions').select('code,name,established_year,affiliation,address,campus_area_acres,website,vision,mission,principal_message,management_message').eq('code', 'GCT').maybeSingle();
    if (error) throw error;
    if (data) return data as Institution;
  }
  const i = S.institutions[0];
  return { code: i.code, name: i.name, established_year: i.established_year, affiliation: i.affiliation, address: i.address, campus_area_acres: i.campus_area_acres,
    website: i.website, vision: null, mission: null, principal_message: null, management_message: null };
});

export const getFacts = cache(async (): Promise<Fact[]> => {
  const db = await serverClient();
  if (db) {
    const { data, error } = await db.from('institution_facts').select('key,label,value,as_of,group_name,source').order('sort_order');
    if (error) throw error;
    return data as Fact[];
  }
  return S.facts.map(f => ({ key: f.key, label: f.label, value: f.value, as_of: (f as { as_of?: string }).as_of ?? null, group_name: f.group, source: srcName(f.source) }));
});

function seedDepartment(x: Seed['departments'][number], i: number): Department {
  return {
    id: `seed-${i}`, slug: x.slug, name: x.name, short_name: x.short, overview: (x as { extra?: string }).extra ?? null, vision: null, mission: null,
    faculty_count: x.faculty, lab_count: x.labs, nba_accredited: Boolean((x as { nba?: boolean }).nba), contact_email: null, contact_phone: null, source: S.sources.dept,
    programmes: x.programmes.map(([degree, name, level, yrs], k): Programme => ({ id: `seed-${i}-${k}`, degree: String(degree), name: String(name), level: level as Programme['level'],
      duration_years: Number(yrs), intake: null, eligibility: null, annual_fee_inr: null, fee_approved: false })),
    laboratories: x.lab_names.map(name => ({ name, description: null })),
  };
}

export const getDepartments = cache(async (): Promise<Department[]> => {
  const db = await serverClient();
  if (db) {
    const { data, error } = await db.from('departments')
      .select('id,slug,name,short_name,overview,vision,mission,faculty_count,lab_count,nba_accredited,contact_email,contact_phone,source,programmes(id,degree,name,level,duration_years,intake,eligibility,annual_fee_inr,fee_approved),laboratories(name,description)')
      .order('sort_order');
    if (error) throw error;
    return data as unknown as Department[];
  }
  return S.departments.map(seedDepartment);
});

export const getDepartment = cache(async (slug: string) => (await getDepartments()).find(d => d.slug === slug) ?? null);

export const getFacilities = cache(async (): Promise<Facility[]> => {
  const db = await serverClient();
  if (db) {
    const { data, error } = await db.from('facilities').select('slug,name,category,description,capacity,timings,metrics,publish_status,source').order('category');
    if (error) throw error;
    return data as Facility[];
  }
  return S.facilities.filter(f => !('status' in f) || f.status === 'published').map(f => ({ slug: f.slug, name: f.name, category: f.category, description: f.description, capacity: null, timings: null,
    metrics: f.metrics.map(([label, value]) => ({ label, value })), publish_status: 'published' as const, source: srcName(f.source) }));
});

/** Facilities named in the brief that the college has not yet verified (shown as placeholders). */
export const pendingFacilityNames = (): string[] => S.facilities.filter(f => 'status' in f && f.status === 'pending_verification').map(f => f.name);

export const getPlacementStats = cache(async (): Promise<PlacementStat[]> => {
  const db = await serverClient();
  if (db) {
    const { data, error } = await db.from('placement_stats').select('academic_year,level,students_graduated,students_eligible,unique_students_placed,total_offers,internships,higher_studies,highest_lpa,average_lpa,median_lpa,source').is('department_id', null).order('academic_year', { ascending: false });
    if (error) throw error;
    return data as PlacementStat[];
  }
  return S.placements.map(p => ({ academic_year: p.year, level: p.level, students_graduated: p.graduated, students_eligible: null, unique_students_placed: p.placed, total_offers: null,
    internships: null, higher_studies: null, highest_lpa: null, average_lpa: null, median_lpa: p.median, source: srcName(p.source) }));
});

export const getCompanies = cache(async (): Promise<{ name: string; logo_verified: boolean; source: string | null }[]> => {
  const db = await serverClient();
  if (db) {
    const { data, error } = await db.from('companies').select('name,logo_verified,source').order('name');
    if (error) throw error;
    return data;
  }
  return S.companies.map(name => ({ name, logo_verified: false, source: S.sources.claim }));
});

export const getAccreditations = cache(async (): Promise<Accreditation[]> => {
  const db = await serverClient();
  if (db) {
    const { data, error } = await db.from('accreditation_records').select('body,scope,grade,score,source').order('body');
    if (error) throw error;
    return data as Accreditation[];
  }
  return S.accreditations.map(a => ({ body: a.body, scope: a.scope ?? null, grade: (a as { grade?: string }).grade ?? null, score: (a as { score?: string }).score ?? null, source: S.sources.aqar }));
});

export const getBuildings = cache(async (): Promise<Building[]> => {
  const db = await serverClient();
  if (db) {
    const { data, error } = await db.from('buildings')
      .select('code,name,building_type,floors,floors_verified,position_verified,accessibility,publish_status,building_departments(verified,departments(slug,name)),facilities(slug,name)');
    if (error) throw error;
    type Row = Omit<Building, 'departments'> & { building_departments: { verified: boolean; departments: { slug: string; name: string } | null }[] };
    return (data as unknown as Row[]).map(({ building_departments, ...b }) => ({ ...b,
      departments: building_departments.filter(x => x.departments).map(x => ({ slug: x.departments!.slug, name: x.departments!.name, verified: x.verified })) }));
  }
  const depts = S.departments;
  return S.buildings.filter(b => b.status === 'published').map(b => ({
    code: b.code, name: b.name, building_type: b.type, floors: b.floors, floors_verified: false, position_verified: false, accessibility: null, publish_status: 'published' as const,
    departments: 'dept' in b && b.dept ? depts.filter(d => d.slug === b.dept).map(d => ({ slug: d.slug, name: d.name, verified: false })) : [],
    facilities: S.facilities.filter(f => 'building' in f && f.building === b.code).map(f => ({ slug: f.slug, name: f.name })),
  }));
});

export const getProgrammeOptions = cache(async () => {
  const deps = await getDepartments();
  return deps.flatMap(d => d.programmes.map(p => ({ id: p.id.startsWith('seed-') ? null : p.id, label: `${p.degree} ${p.name}`, level: p.level })));
});
