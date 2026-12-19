import { IndexPage } from '../corporate/Corporate'
import { technology } from '../corporate/catalog'
import { publicMetadata } from '../corporate/seo'
export const metadata=publicMetadata('/tecnologia','Tecnología para ingeniería y minería','Conoce AMA Mining Studio y los módulos de análisis territorial, superposiciones, relieve y topografía.')
export default function Page(){return <IndexPage title={'Tecnología para ingeniería y minería'} description={'Conoce AMA Mining Studio y los módulos de análisis territorial, superposiciones, relieve y topografía.'} base="/tecnologia" entries={technology}/>}
