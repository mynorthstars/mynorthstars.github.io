import type { Metadata } from 'next';

import { pageMetadata } from '@/lib/pages';
import { GroupExperience } from '@/experiences/group-experience';

export const metadata: Metadata = pageMetadata('group', 'ar');

export default function GroupPage() {
  const Component = GroupExperience;
  return <Component locale="ar" />;
}
