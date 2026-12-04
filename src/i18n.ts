import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

void i18n.use(initReactI18next).init({
  lng: 'pt-BR',
  fallbackLng: 'pt-BR',
  interpolation: { escapeValue: false },
  resources: {
    'pt-BR': { translation: {
      area: 'Diversidade da vida',
      lab: 'Laboratório de Botânica',
      stations: 'Estações',
      overview: 'Visão geral',
      controls: 'Controles',
    } },
  },
})
