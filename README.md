# Spice Garden — Full-Stack 3D Restaurant Website (Python Flask + SQLite)

Your original frontend layout, colors, typography, and sections are **100% preserved**, enhanced with:
- Interactive **3D perspective tilt** on specialty cards, menu cards, gallery images, and guest review cards
- Floating 3D `EST. 2020` stamp & smooth 3D scroll-reveal transitions
- Full **Python Flask backend** (`app.py`) with **SQLite database** (`reservations.db`)
- **Table Reservation API** (`POST /api/reservations`, `GET /api/reservations`, `DELETE /api/reservations/<id>`)
- **Admin Dashboard** (`/admin`) to view and manage table reservations

## How to Run
1. Extract this ZIP file.
2. Open a terminal inside the `spice_garden_fullstack` folder.
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the Python server:
   ```bash
   python app.py
   ```
5. Open your browser at:
   - Website: `http://127.0.0.1:5000`
   - Admin Dashboard: `http://127.0.0.1:5000/admin`
