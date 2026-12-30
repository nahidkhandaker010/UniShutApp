import { readDemoUser } from './staffDemo'
import { journeyApi, journeyRequest } from './journeyApi';
import { storeAuth, clearAuth } from './authStorage';
import { api as request } from "./api";

export const unishutApi = {
  async login(email, password, role, rememberMe = false) {
    const response = await request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password, role, rememberMe }) });
    const data = await authResponse(response);
    if (data.user?.role !== role) throw new Error('This account does not match the selected role.');
    return storeAuth(data, rememberMe);
  },
  async register(payload, file) {
    const body = new FormData();
    body.append('registration', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
    if (file) body.append('idCard', file);
    const response = await request('/auth/register', { method: 'POST', body });
    return storeAuth(await authResponse(response), false);
  },

  async getDashboard(role, userId) {
    const [trips, buses, reservations, routes] = await Promise.all([
      this.getTrips(), this.getBuses(), role === 'ADMIN' ? journeyRequest('/reservations') : role === 'STUDENT' ? this.getReservations(userId) : Promise.resolve([]), this.getRoutes(),
    ]);
    return { trips, buses, reservations, routes };
  },
  async getTripLocation(tripId) {
    const response = await request('/locations/trip/' + tripId);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('GPS information is unavailable.');
    return response.json();
  },

  async getTrips() {
    const response = await request("/trips");

    if (!response.ok) {
      throw new Error("Failed to load trips");
    }

    const trips = await response.json();
    const assignments = readDemoUser() ? [] : await journeyRequest('/driver-rotation/assignments');
    return trips.map(trip => { const assignment = assignments.find(row => row.tripId === trip.id); return { ...trip, assignedDriverId: assignment?.driverId, assignedDriverName: assignment?.driverName }; });
  },

  async getTrip(id) {
    const response = await request(`/trips/${id}`);

    if (!response.ok) {
      throw new Error("Trip not found");
    }

    return response.json();
  },

  async getBuses() {
    const response = await request("/buses");

    if (!response.ok) {
      throw new Error("Failed to load buses");
    }

    return response.json();
  },

  async getRoutes() {
    const response = await request("/routes");

    if (!response.ok) {
      throw new Error("Failed to load routes");
    }

    return response.json();
  },

  async getReservations(userId) {
    const response = await request(`/reservations/user/${userId}`);

    if (!response.ok) {
      throw new Error("Failed to load reservations");
    }

    return response.json();
  },

  async reserve(userId, tripId, seat) {
    const result=await journeyApi.hold(tripId,seat);
    return result.status==='HELD'?journeyApi.confirm(result.id):result;
  },
  async cancelReservation(id) {
    return journeyApi.cancel(id);
  },

  async getUsers() {
    const response = await request("/users");

    if (!response.ok) {
      throw new Error("Failed to load users");
    }

    return response.json();
  },

  async saveEntity(type, entity) {
    if (!['buses', 'routes', 'trips'].includes(type)) throw new Error('Unsupported record type.');
    return journeyRequest('/' + type + (entity.id ? '/' + entity.id : ''), {
      method: entity.id ? 'PUT' : 'POST',
      body: JSON.stringify(entity),
    });
  },

  async deleteEntity(type, id) {
    if (!['buses', 'routes', 'trips'].includes(type)) throw new Error('Unsupported record type.');
    return journeyRequest('/' + type + '/' + id, { method: 'DELETE' });
  },

  resetDemo() { clearAuth(); },
};

// keep old frontend imports working
export const api = unishutApi;

async function authResponse(response) {
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const details = data?.data && typeof data.data === 'object' ? Object.values(data.data).join(' ') : '';
    throw new Error(details || data?.message || 'Unable to authenticate. Please try again.');
  }
  return data;
}
