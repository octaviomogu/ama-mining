import { IndexPage } from '../corporate/Corporate'
import { services } from '../corporate/catalog'
import { publicMetadata } from '../corporate/seo'
export const metadata=publicMetadata('/servicios','Servicios mineros','Constitución, remates, estudios, protección de activos e ingeniería minera. Elige el servicio que corresponde a tu proyecto.')
export default function Page(){return <IndexPage title={'Servicios mineros'} description={'Constitución, remates, estudios, protección de activos e ingeniería minera. Elige el servicio que corresponde a tu proyecto.'} base="/servicios" entries={services}/>}
