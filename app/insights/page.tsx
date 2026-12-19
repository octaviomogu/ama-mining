import { IndexPage } from '../corporate/Corporate'
import { articles } from '../corporate/catalog'
import { publicMetadata } from '../corporate/seo'
export const metadata=publicMetadata('/insights','Conocimiento minero: guías AMA','Artículos de preparación y buenas prácticas para orientar estudios y decisiones profesionales sobre activos mineros.')
export default function Page(){return <IndexPage title={'Conocimiento minero: guías AMA'} description={'Artículos de preparación y buenas prácticas para orientar estudios y decisiones profesionales sobre activos mineros.'} base="/insights/guias" entries={articles}/>}
