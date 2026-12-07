import axios from 'axios';

import { REQUEST_TIMEOUTS } from './requestTimeouts';

export const apiClient = axios.create({
    baseURL: '/',

    timeout: REQUEST_TIMEOUTS.DEFAULT,

    headers: {
        'Content-Type': 'application/json',
    },
});