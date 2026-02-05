// Circulation API exports
export const circulations = {
  getCheckouts: async (patronId: string) => {
    const response = await fetch(`/api/v1/staff/patrons/${patronId}/checkouts`);
    return response.json();
  },

  checkout: async (patronId: string, itemId: string) => {
    const response = await fetch(`/api/v1/staff/checkouts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ patron_id: patronId, item_id: itemId }),
    });
    return response.json();
  },

  checkin: async (itemId: string) => {
    const response = await fetch(`/api/v1/staff/checkins`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item_id: itemId }),
    });
    return response.json();
  },

  renew: async (checkoutId: string) => {
    const response = await fetch(`/api/v1/staff/checkouts/${checkoutId}/renew`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
    });
    return response.json();
  },
};
