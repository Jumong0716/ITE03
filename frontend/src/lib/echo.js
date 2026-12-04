import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import api from '../api';

window.Pusher = Pusher;

const echo = new Echo({
    broadcaster: 'reverb',
    key: import.meta.env.VITE_REVERB_APP_KEY,
    wsHost: import.meta.env.VITE_REVERB_HOST,
    wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? 8080),
    wssPort: Number(import.meta.env.VITE_REVERB_PORT ?? 443),
    forceTLS: (import.meta.env.VITE_REVERB_SCHEME ?? 'http') === 'https',
    enabledTransports: ['ws', 'wss'],

    // Private-channel authorization goes through your existing api.js,
    // which already adds the Sanctum token from localStorage 'auth_token'.
    // The token is read at the moment of each request, so logging in
    // after the page loads still works. Endpoint: http://127.0.0.1:8000/api/broadcasting/auth
    authorizer: (channel) => ({
        authorize: (socketId, callback) => {
            api.post('/broadcasting/auth', {
                socket_id: socketId,
                channel_name: channel.name,
            })
                .then((response) => callback(null, response.data))
                .catch((error) => callback(error, null));
        },
    }),
});

export default echo;