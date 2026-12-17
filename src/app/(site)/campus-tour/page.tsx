import type { Metadata } from 'next';
import CampusViewer from '@/components/campus/CampusViewer';
import { getBuildings, getDepartments } from '@/lib/data';
import { Section } from '@/components/ui';

export const metadata: Metadata = { title: '3D campus tour', description: 'Explore the campus in 3D: aerial, front, rear, side and top views, walk the roads, click buildings and step inside illustrative classrooms, labs, library, auditorium and hostel rooms.' };
export const revalidate = 600;

export default async function CampusTour() {
  const [buildings, departments] = await Promise.all([getBuildings(), getDepartments()]);
  return (
    <>
      <section className="bg-navy-950 pb-10 pt-8 text-white">
        <div className="mx-auto max-w-7xl px-4">
          <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">Explore the campus in 3D</h1>
          <p className="mt-2 max-w-3xl text-sm text-slate-300">Move around it like a map: drag to pan, right-drag (or Ctrl + drag) to rotate and tilt, scroll or pinch to zoom, use <b>Street level</b> to walk, or press <b>Guided tour</b>.
            The sun and shadows follow the real time at the campus. Buildings stand where the satellite map shows them; their shapes and heights are approximate until the college supplies a site plan, and interiors are illustrative.</p>
          <div className="mt-6"><CampusViewer buildings={buildings} departments={departments.map(d => ({ slug: d.slug, name: d.name, lab_count: d.lab_count, laboratories: d.laboratories }))} /></div>
          <noscript><p className="mt-4 text-sm">The 3D tour needs JavaScript. Watch the video tour below.</p></noscript>
        </div>
      </section>
      <Section id="video" title="Video tour" eyebrow="Low-bandwidth option" intro="A recorded flythrough of an earlier version of the model, made before the campus was placed on the real map (1 min 50 s, 720p, about 20 MB).">
        <video controls preload="none" poster="/media/hero-poster.jpg" className="w-full rounded-2xl shadow" aria-label="Campus video tour">
          <source src="/media/campus-tour-720p.mp4" type="video/mp4" />
        </video>
      </Section>
    </>
  );
}
