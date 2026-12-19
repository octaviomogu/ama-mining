import { IndexPage } from '../corporate/Corporate'
import { tools } from '../corporate/catalog'
import { publicMetadata } from '../corporate/seo'
export const metadata=publicMetadata('/herramientas','Herramientas mineras y geoespaciales','Consulta herramientas públicas de coordenadas, geodesia, catastro, patentes y preparación de mensuras.')
export default function Page(){return <IndexPage title={'Herramientas mineras y geoespaciales'} description={'Consulta herramientas públicas de coordenadas, geodesia, catastro, patentes y preparación de mensuras.'} base="/herramientas" entries={tools}/>}
