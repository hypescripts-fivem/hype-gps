import { createApp } from 'vue'
import { createPinia } from 'pinia'
import '@vezironi/veyra-ui/style.css'
import './style.css'
import App from './App.vue'
import { handleMessage, messageEvent } from './utils/events'
import { isNative } from './utils/nui'
import { useDeviceStore } from './store/device'
import { isCloseKey } from './utils/keys'

const app = createApp(App).use(createPinia())

messageEvent()

// ESC: cihazı kapat (Lua odağı bırakır). keydown: giriş alanındaki ESC'yi (iptal) ayırt edebilmek için
window.addEventListener('keydown', (event) => {
    const device = useDeviceStore()
    if (device.visible && isCloseKey(event)) device.Close()
})

app.mount('#app')

// Tarayıcı önizlemesi: Lua yerine sahte sunucu açar ve örnek hareketleri başlatır
if (!isNative) {
    import('./mock/server').then(({ mockServer }) => {
        handleMessage('nui/open', mockServer.openPayload())
        mockServer.startSimulation()
    })
}
