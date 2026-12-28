
      // Application State
      const state = {
        theme: localStorage.getItem('ticostay-theme') || 'light',
        currency: 'CRC',
        category: 'all',
          textoLibre: '',
        zone: 'all',
        provincia: 'all',
        canton: 'all',
        nights: 4,
        days: 5,
        adults: 2,
        children: 0,
        rooms: 1,
        filters: {
          ley7600: false,
          senior: false,
          petFriendly: false,
          adultsOnly: false,
          sinpe: false,
          budget: false
        },
        activeProperty: null,
        precioMin: 0,
        precioMax: 100000
      };

      // Architectural SVG Artwork Generator (100% offline, deterministic)
