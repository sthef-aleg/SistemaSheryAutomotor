import { getAuth } from 'firebase/auth';
import { app } from './firebase';

// Auth va en archivo aparte: solo lo usa el sistema (/admin), no la web pública.
export const auth = getAuth(app);
