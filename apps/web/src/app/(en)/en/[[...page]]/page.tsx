import { createLocalePage } from '@/lib/locale-page';

const route = createLocalePage('en');

export const dynamicParams = false;
export const generateStaticParams = route.generateStaticParams;
export const generateMetadata = route.generateMetadata;
export default route.Page;
