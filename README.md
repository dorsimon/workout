# Workout Tracker

A comprehensive web application for tracking personal workouts and analyzing performance with mobile compatibility and Google Drive integration.

## Features

### 🏋️ Workout Management
- Add multiple exercises per workout
- Track sets, reps, and weight for each exercise
- Automatic exercise name completion based on previous entries
- Date-based workout organization

### 📊 Performance Analytics
- Visual progress charts for each exercise
- AI-powered insights and recommendations
- Exercise correlation analysis
- Achievement tracking and milestones

### ☁️ Data Synchronization
- Local storage for offline access
- Google Drive integration for cloud backup
- Automatic data synchronization
- **Multiple export formats**: JSON, CSV, TXT, and Excel (XLSX)
- Export functionality for data portability

### 📱 Mobile Responsive
- Optimized for mobile devices
- Touch-friendly interface
- Responsive design for all screen sizes

## Setup Instructions

### 1. Google Drive Integration Setup

To enable Google Drive functionality, you need to set up a Google Cloud Project:

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google Drive API
4. Create credentials (OAuth 2.0 Client ID)
5. Add your domain to authorized origins
6. Replace the placeholder values in `script.js`:

```javascript
// In the loadGoogleDriveAPI() method, replace:
apiKey: 'YOUR_API_KEY', // Replace with your Google API key
clientId: 'YOUR_CLIENT_ID', // Replace with your Google Client ID
```

### 2. Local Setup

1. Download all files to a local directory
2. Open `index.html` in a web browser
3. The application will work immediately with local storage
4. For Google Drive features, complete the setup above

## Usage

### Account Tab
- Connect to Google Drive for cloud backup
- View account statistics and data size
- **Export workout data in multiple formats:**
  - **JSON**: Complete data with metadata
  - **CSV**: Spreadsheet format for analysis
  - **TXT**: Human-readable text format
  - **Excel (XLSX)**: Microsoft Excel compatible

### Add Workout Tab
- Select workout date
- Add exercises with sets, reps, and weight
- Use autocomplete for exercise names
- Save workouts to local storage and Google Drive

### Review Tab
- Filter data by exercise and date range
- View progress charts and trends
- Read AI-generated insights
- Track achievements and milestones

## Data Structure

The application stores data in two main formats:

### Workouts
```json
{
  "id": 1234567890,
  "date": "2024-01-15",
  "exercises": [
    {
      "name": "Bench Press",
      "sets": 3,
      "reps": 10,
      "weight": 80
    }
  ],
  "createdAt": "2024-01-15T10:30:00.000Z"
}
```

### Exercises
```json
["Bench Press", "Squat", "Deadlift", "Overhead Press"]
```

## Browser Compatibility

- Chrome 60+
- Firefox 55+
- Safari 12+
- Edge 79+

## Privacy and Security

- All data is stored locally in your browser
- Google Drive integration uses OAuth 2.0 for secure authentication
- No data is sent to third-party servers (except Google Drive when connected)
- You have full control over your data

## Troubleshooting

### Google Drive Connection Issues
- Ensure your Google Cloud Project has the Drive API enabled
- Check that your client ID and API key are correct
- Verify that your domain is added to authorized origins

### Data Not Syncing
- Check your internet connection
- Ensure you're logged into the correct Google account
- Try disconnecting and reconnecting to Google Drive

### Mobile Display Issues
- Ensure you're using a modern mobile browser
- Try refreshing the page
- Check that JavaScript is enabled

## Contributing

This is a personal project, but suggestions and improvements are welcome!

## License

This project is for personal use. Feel free to modify and adapt for your own needs.
