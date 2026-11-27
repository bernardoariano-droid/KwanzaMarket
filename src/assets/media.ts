import heroStorefrontImg from './images/hero_angomarket_storefront_1795803657340.jpg';
import tecnologiaCoverImg from './images/cat_tecnologia_1795804413141.jpg';
import agropecuariaCoverImg from './images/cat_agropecuaria_1795804413206.jpg';
import comercioGeralCoverImg from './images/cat_comercio_geral_1795804413507.jpg';
import cosmeticaHigieneCoverImg from './images/cat_cosmetica_higiene_1795804414462.jpg';
import vestuarioModaCoverImg from './images/cat_vestuario_moda_1795804414348.jpg';
import digitaisCoverImg from './images/category_produtos_digitais_1795803658092.jpg';
import defaultCoverImg from './images/default_product_cover_1795803658604.jpg';
import { ProductCategory } from '../types';

export const STORE_MEDIA = {
  heroStorefront: heroStorefrontImg,
  tecnologia: tecnologiaCoverImg,
  agropecuaria: agropecuariaCoverImg,
  comercio_geral: comercioGeralCoverImg,
  cosmetica_higiene: cosmeticaHigieneCoverImg,
  vestuario_moda: vestuarioModaCoverImg,
  produtos_digitais: digitaisCoverImg,
  defaultCover: defaultCoverImg,
};

export function getDefaultCoverByCategory(category: ProductCategory): string {
  switch (category) {
    case 'tecnologia':
      return tecnologiaCoverImg;
    case 'agropecuaria':
      return agropecuariaCoverImg;
    case 'comercio_geral':
      return comercioGeralCoverImg;
    case 'cosmetica_higiene':
      return cosmeticaHigieneCoverImg;
    case 'vestuario_moda':
      return vestuarioModaCoverImg;
    case 'produtos_digitais':
      return digitaisCoverImg;
    default:
      return defaultCoverImg;
  }
}
