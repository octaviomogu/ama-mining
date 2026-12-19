import { Home, OrganizationData } from './corporate/Corporate'
import { publicMetadata } from './corporate/seo'
export const metadata=publicMetadata('/','Constitución, remates y protección de concesiones mineras','AMA Mining: constitución de concesiones, estudios de activos mineros, remates, protección estratégica, ingeniería y tecnología minera en Chile.')
export default function Page(){return <><OrganizationData/><Home/></>}
