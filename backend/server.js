require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const AdmZip = require('adm-zip');
const fsExtra = require('fs-extra');
const csv = require('csv-parser');

const app = express();
const PORT = process.env.PORT || 5000;

// Configure multer for file upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = 'uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir);
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: function (req, file, cb) {
    if (file.mimetype === 'application/zip' || file.mimetype === 'application/x-zip-compressed') {
      cb(null, true);
    } else {
      cb(new Error('Only zip files are allowed!'), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Middleware
app.use(cors());
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB connected'))
    .catch(err => console.error('MongoDB connection error:', err));

// User Schema and Model
const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true },
    group: { type: String, enum: ['Customer', 'Employee', 'Partner', 'Other', 'Amazon Reviewer'], default: 'Customer' },
    registrationDate: { type: Date, default: Date.now }
});
const User = mongoose.model('User', userSchema);

// Feedback Schema and Model
const feedbackSchema = new mongoose.Schema({
    text: { type: String, required: true },
    sentiment: { type: String, enum: ['Positive', 'Neutral', 'Negative'], required: true },
    timestamp: { type: Date, default: Date.now },
    source_channel: { type: String, enum: ['Web', 'Email', 'Social Media', 'Survey', 'Chat'], default: 'Web' },
    stakeholder: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});

const Feedback = mongoose.model('Feedback', feedbackSchema);

// Amazon Review Schema and Model
const amazonReviewSchema = new mongoose.Schema({
    reviewText: { type: String, required: true },
    rating: { type: Number, required: true },
    sentiment: { type: String, enum: ['Positive', 'Neutral', 'Negative'], required: true },
    productName: { type: String },
    brand: { type: String },
    username: { type: String }, // New field for review username
    reviewDate: { type: Date, default: Date.now },
    sourceFile: { type: String }, // To track which file it came from
});
const AmazonReview = mongoose.model('AmazonReview', amazonReviewSchema);

// --- Sentiment Analysis Logic (Placeholder) ---
// This is a highly simplified mock for demonstration.
// A real sentiment analysis would involve training a robust NLP model or using a service.
function getSentiment(text) {
    text = text.toLowerCase();

    const positiveWords = [
        "great", "excellent", "good", "satisfied", "positive", "amazing", 
        "fantastic", "love it", "perfect", "fabulous", "best", "wonderful", 
        "awesome", "superb", "happy", "pleased", "recommend", "smooth",
        "efficient", "reliable", "quick", "easy to use", "convenient", "impressive"
    ];

    const negativeWords = [
        "bad", "crashing", "negative", "could be improved", "poor", "terrible", 
        "hate it", "not working", "awful", "disappointing", "frustrating", 
        "slow", "buggy", "unreliable", "difficult", "issues", "problem", "worst"
    ];

    const neutralWords = [
        "okay", "average", "normal", "standard", "regular", "decent", "alright",
        "neither", "so-so", "typical", "functional", "acceptable"
    ];

    const negationWords = ["not", "no", "n't", "never", "hardly", "barely", "scarcely", "without"];

    let sentimentScore = 0;

    // Check for positive sentiment
    for (const word of positiveWords) {
        if (text.includes(word)) {
            let isNegated = false;
            for (const negWord of negationWords) {
                if (text.includes(`${negWord} ${word}`)) {
                    isNegated = true;
                    break;
                }
            }
            if (!isNegated) {
                sentimentScore += 1; // Increase score for positive words
            } else {
                sentimentScore -= 1; // Decrease score if positive word is negated
            }
        }
    }

    // Check for negative sentiment
    for (const word of negativeWords) {
        if (text.includes(word)) {
            let isNegated = false;
            for (const negWord of negationWords) {
                if (text.includes(`${negWord} ${word}`)) {
                    isNegated = true;
                    break;
                }
            }
            if (!isNegated) {
                sentimentScore -= 1; // Decrease score for negative words
            } else {
                sentimentScore += 1; // Increase score if negative word is negated (e.g., "not bad")
            }
        }
    }

    if (sentimentScore > 0) {
        return "Positive";
    } else if (sentimentScore < 0) {
        return "Negative";
    } else {
        // If no strong positive or negative sentiment, check for neutral words
        for (const word of neutralWords) {
            if (text.includes(word)) {
                return "Neutral";
            }
        }
        // Default to Neutral if no sentiment found
        return "Neutral";
    }
}

// Seed initial data (optional, for demonstration)
async function seedData() {
    // Always drop collections to ensure fresh data for development
    try {
        await AmazonReview.collection.drop();
        console.log("AmazonReview collection dropped.");
    } catch (e) {
        if (e.code === 26) { // 26 is the error code for collection not found
            console.log("AmazonReview collection does not exist, skipping drop.");
        } else {
            console.error("Error dropping AmazonReview collection:", e);
        }
    }

    try {
        await User.collection.drop();
        console.log("User collection dropped.");
    } catch (e) {
        if (e.code === 26) { // 26 is the error code for collection not found
            console.log("User collection does not exist, skipping drop.");
        } else {
            console.error("Error dropping User collection:", e);
        }
    }

    // Remove static user seeding and collect unique usernames from reviews
    // const userCount = await User.countDocuments();
    // if (userCount === 0) {
    //     console.log("Seeding initial user data...");
    //     await User.insertMany([
    //         { name: "Alice Johnson", email: "alice@example.com", group: "Customer" },
    //         { name: "Bob Williams", email: "bob@example.com", group: "Employee" },
    //         { name: "Charlie Brown", email: "charlie@example.com", group: "Customer" },
    //         { name: "Diana Prince", email: "diana@example.com", group: "Partner" },
    //     ]);
    // }

        console.log("Seeding initial Amazon review data from CSVs...");
        const reviewsToInsert = [];
    const uniqueUsernames = new Set(); // To collect unique usernames
        const csvFiles = [
            'Datafiniti_Amazon_Consumer_Reviews_of_Amazon_Products.csv',
            'Datafiniti_Amazon_Consumer_Reviews_of_Amazon_Products_May19.csv',
            '1429_1.csv'
        ];

        for (const file of csvFiles) {
            const csvFilePath = path.join(__dirname, '..', 'rawdata', file);
            let rowCountForFile = 0;
        let reviewsWithUsername = 0;
            console.log(`Processing file: ${file}`);

            await new Promise((resolve, reject) => {
                fs.createReadStream(csvFilePath)
                    .pipe(csv())
                    .on('data', (row) => {
                        rowCountForFile++;
                        const reviewText = row['reviews.text'] || row['text'] || '';
                        const rating = parseInt(row['reviews.rating'] || row['rating']) || 0;
                        const productName = row['name'] || row['productName'] || '';
                        const brand = row['brand'] || '';
                    const username = row['reviews.username'] || row['username'] || 'Anonymous Amazon Reviewer'; // Assign default username
                        const reviewDate = row['reviews.date'] ? new Date(row['reviews.date']) : new Date();

                    if (username) {
                        reviewsWithUsername++;
                        uniqueUsernames.add(username); // Add to unique usernames set
                    }

                        if (reviewText && rating >= 1 && rating <= 5) {
                            reviewsToInsert.push({
                                reviewText: reviewText,
                                rating: rating,
                                sentiment: getSentimentFromRating(rating),
                                productName: productName,
                                brand: brand,
                                username: username,
                                reviewDate: reviewDate,
                                sourceFile: file // Track which file it came from
                            });
                        }
                    })
                    .on('end', () => {
                    console.log(`Finished processing ${file}. Total rows: ${rowCountForFile}. Reviews with username: ${reviewsWithUsername}. Valid reviews for insert: ${reviewsToInsert.length} (cumulative)`);
                        resolve();
                    })
                    .on('error', (error) => {
                        console.error(`Error reading CSV file ${file}:`, error);
                        reject(error);
                    });
            });
        }

    console.log(`CSV parsing complete. Total reviews collected for insertion: ${reviewsToInsert.length}`);
        if (reviewsToInsert.length > 0) {
            console.log(`Inserting ${reviewsToInsert.length} Amazon reviews.`);
            // Insert in batches to avoid overwhelming MongoDB
            const batchSize = 1000;
            for (let i = 0; i < reviewsToInsert.length; i += batchSize) {
                const batch = reviewsToInsert.slice(i, i + batchSize);
                await AmazonReview.insertMany(batch);
            }
            console.log("Amazon review data seeded successfully.");
        } else {
            console.log("No Amazon review data found to seed from CSVs.");
        }

    // Seed unique Amazon review users into the User collection
    if (uniqueUsernames.size > 0) {
        console.log(`Attempting to seed ${uniqueUsernames.size} unique Amazon review users.`);
        const usersToInsert = Array.from(uniqueUsernames).map(username => ({
            name: username,
            email: `${username.toLowerCase().replace(/[^a-z0-9]/g, '')}@amazonreviewer.com`, // Generate unique email
            group: 'Amazon Reviewer',
            registrationDate: new Date()
        }));
        
        // Log the number of users to insert and a sample
        console.log(`Prepared ${usersToInsert.length} users for insertion.`);
        if (usersToInsert.length > 0) {
            console.log('Sample of users to insert:', usersToInsert.slice(0, 5)); // Log first 5 users
        }

        try {
            console.log('Starting User.insertMany...');
            await User.insertMany(usersToInsert); // Removed { ordered: false }
            console.log("Amazon review users seeded successfully.");
        } catch (err) {
            console.error("Error inserting Amazon review users during seeding:", err);
        }
    } else {
        console.log("No unique Amazon review usernames found to seed.");
    }
    // After seeding, you will need to hard refresh your frontend
}

// Helper function to derive sentiment from a rating (1-5 scale)
function getSentimentFromRating(rating) {
    if (rating >= 4) {
        return "Positive";
    } else if (rating === 3) {
        return "Neutral";
    } else {
        return "Negative";
    }
}
seedData();

// --- API Endpoints ---

app.get('/api/sentiment_overview', async (req, res) => {
    try {
        // const now = new Date();
        // // The sentiment overview should show data for the last 12 months based on Amazon Reviews
        // const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1);

        // const query = { reviewDate: { $gte: twelveMonthsAgo, $lte: now } };
        const query = {}; // Temporarily remove date filtering to see full sentiment distribution

        const totalCount = await AmazonReview.countDocuments(query);
        if (totalCount === 0) {
            return res.json({ positive: 0, neutral: 0, negative: 0 });
        }

        const positiveCount = await AmazonReview.countDocuments({ ...query, sentiment: 'Positive' });
        const neutralCount = await AmazonReview.countDocuments({ ...query, sentiment: 'Neutral' });
        const negativeCount = await AmazonReview.countDocuments({ ...query, sentiment: 'Negative' });

        res.json({
            positive: positiveCount,
            neutral: neutralCount,
            negative: negativeCount,
            total: totalCount // Send total count for frontend calculation
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.get('/api/total_messages', async (req, res) => {
    try {
        const total = await AmazonReview.countDocuments();
        res.json({ total });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.get('/api/sentiment_over_time', async (req, res) => {
    try {
        const sentimentData = await AmazonReview.aggregate([
            { $match: { reviewDate: { $ne: null } } }, // Ensure reviewDate exists
            { $group: {
                _id: {
                    year: { $year: "$reviewDate" },
                    month: { $month: "$reviewDate" }
                },
                totalFeedback: { $sum: 1 },
                positiveCount: { $sum: { $cond: [{ $eq: ["$sentiment", "Positive"] }, 1, 0] } },
                neutralCount: { $sum: { $cond: [{ $eq: ["$sentiment", "Neutral"] }, 1, 0] } },
                negativeCount: { $sum: { $cond: [{ $eq: ["$sentiment", "Negative"] }, 1, 0] } }
            }},
            { $project: {
                _id: 0,
                year: "$_id.year",
                month: "$_id.month",
                sentiment_score: {
                    $cond: {
                        if: { $eq: ["$totalFeedback", 0] },
                        then: 0,
                        // Calculate a weighted average: Positive = 1, Neutral = 0, Negative = -1
                        else: { $divide: [{ $add: ["$positiveCount", { $multiply: ["$negativeCount", -1] }] }, "$totalFeedback"] }
                    }
                }
            }},
            { $sort: { year: 1, month: 1 } }
        ]);

        // Convert sentiment score to a 0-100 scale (e.g., -1 to 1 becomes 0 to 100)
        const formattedSentimentData = sentimentData.map(data => {
            const score = ((data.sentiment_score + 1) / 2) * 100;
            const date = new Date(data.year, data.month - 1); // Month is 0-indexed for Date object
            return {
                month: date.toLocaleString('default', { month: 'short' }),
                sentiment_score: Math.round(score)
            };
        });

        res.json(formattedSentimentData);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.get('/api/live_feedback', async (req, res) => {
    try {
        // Fetch from AmazonReview collection, specifically reviewText and sentiment
        const feedback = await AmazonReview.find({}, 'reviewText sentiment').sort({ reviewDate: -1 }).limit(10); // Fetch latest 10 reviews
        res.json(feedback.map(item => ({
            id: item._id, // Map _id to id for consistency with frontend
            text: item.reviewText,
            sentiment: item.sentiment,
            // No timestamp or productName for LiveFeedback as per current frontend needs
        })));
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.post('/api/submit_feedback', async (req, res) => {
    try {
        const { text } = req.body;
        // Derive rating and sentiment for newly submitted feedback based on simplified rules or a placeholder.
        // In a real app, this would use a more sophisticated sentiment analysis.
        const tempSentiment = getSentiment(text); // Using the existing getSentiment for text analysis
        const tempRating = tempSentiment === 'Positive' ? 5 : tempSentiment === 'Neutral' ? 3 : 1; // Assign a rating based on derived sentiment

        const newReview = new AmazonReview({
            reviewText: text,
            rating: tempRating,
            sentiment: tempSentiment,
            productName: 'User Submitted Review', // Default product name for user-submitted reviews
            reviewDate: new Date()
        });
        await newReview.save();
        res.status(201).json(newReview);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.delete('/api/feedback/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await AmazonReview.findByIdAndDelete(id);
        if (!result) {
            return res.status(404).json({ message: 'Feedback not found' });
        }
        res.json({ message: 'Feedback deleted successfully' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// New Analytics Endpoints
app.get('/api/analytics/sentiment_by_channel', async (req, res) => {
    try {
        const data = await Feedback.aggregate([
            { $group: { _id: '$source_channel', positive: { $sum: { $cond: [{ $eq: ['$sentiment', 'Positive'] }, 1, 0] } }, neutral: { $sum: { $cond: [{ $eq: ['$sentiment', 'Neutral'] }, 1, 0] } }, negative: { $sum: { $cond: [{ $eq: ['$sentiment', 'Negative'] }, 1, 0] } }, total: { $sum: 1 } } },
            { $project: { _id: 0, channel: '$_id', positive: { $round: [{ $multiply: [{ $divide: ['$positive', '$total'] }, 100] }, 0] }, neutral: { $round: [{ $multiply: [{ $divide: ['$neutral', '$total'] }, 100] }, 0] }, negative: { $round: [{ $multiply: [{ $divide: ['$negative', '$total'] }, 100] }, 0] }, total: '$total' } }
        ]);
        res.json(data);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

app.get('/api/analytics/sentiment_by_group', async (req, res) => {
    try {
        const data = await Feedback.aggregate([
            { $lookup: { from: 'users', localField: 'stakeholder', foreignField: '_id', as: 'stakeholderInfo' } },
            { $unwind: '$stakeholderInfo' },
            { $group: { _id: '$stakeholderInfo.group', positive: { $sum: { $cond: [{ $eq: ['$sentiment', 'Positive'] }, 1, 0] } }, neutral: { $sum: { $cond: [{ $eq: ['$sentiment', 'Neutral'] }, 1, 0] } }, negative: { $sum: { $cond: [{ $eq: ['$sentiment', 'Negative'] }, 1, 0] } }, total: { $sum: 1 } } },
            { $project: { _id: 0, group: '$_id', positive: { $round: [{ $multiply: [{ $divide: ['$positive', '$total'] }, 100] }, 0] }, neutral: { $round: [{ $multiply: [{ $divide: ['$neutral', '$total'] }, 100] }, 0] }, negative: { $round: [{ $multiply: [{ $divide: ['$negative', '$total'] }, 100] }, 0] }, total: '$total' } }
        ]);
        res.json(data);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// New Users Endpoints
app.get('/api/users', async (req, res) => {
    try {
        const { search, page = 1, limit = 10 } = req.query; // Add page and limit parameters
        const query = {};
        const skip = (parseInt(page) - 1) * parseInt(limit);

        if (search) {
            const searchRegex = new RegExp(search, 'i'); // Case-insensitive search
            query.$or = [
                { name: searchRegex },
                { email: searchRegex },
                { group: searchRegex }
            ];
        }

        const totalUsers = await User.countDocuments(query); // Get total count for pagination
        const users = await User.find(query).skip(skip).limit(parseInt(limit));
        res.json({ users, total: totalUsers }); // Return users and total count
    } catch (err) {
        console.error('Error fetching users:', err);
        res.status(500).json({ message: err.message });
    }
});

app.get('/api/users/:id/feedback', async (req, res) => {
    try {
        const userId = req.params.id;
        const userFeedback = await Feedback.find({ stakeholder: userId }).sort({ timestamp: -1 });
        res.json(userFeedback);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// New endpoint to get total user count
app.get('/api/users/total-count', async (req, res) => {
    try {
        const totalUsers = await User.countDocuments({});
        console.log(`Total users in DB: ${totalUsers}`);
        res.json({ total: totalUsers });
    } catch (err) {
        console.error('Error fetching total user count:', err);
        res.status(500).json({ message: err.message });
    }
});

// Add new endpoint for zip file upload
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const zip = new AdmZip(req.file.path);
    const zipEntries = zip.getEntries();
    
    // Process the zip file contents here
    // For now, we'll just return the list of files
    const fileList = zipEntries.map(entry => entry.entryName);
    
    // Clean up the uploaded file
    fs.unlinkSync(req.file.path);
    
    res.json({
      message: 'File uploaded successfully',
      files: fileList
    });
  } catch (error) {
    console.error('Error processing zip file:', error);
    res.status(500).json({ message: 'Error processing zip file' });
  }
});

// Add new endpoint to read CSV files
app.get('/api/read-csv', async (req, res) => {
    try {
        const filePath = path.join(__dirname, '../rawdata/Datafiniti_Amazon_Consumer_Reviews_of_Amazon_Products_May19.csv');
        const results = [];
        
        // Read first 5 rows of the CSV file
        await new Promise((resolve, reject) => {
            fsExtra.createReadStream(filePath)
                .pipe(csv())
                .on('data', (data) => {
                    if (results.length < 5) {
                        results.push(data);
                    } else {
                        resolve();
                    }
                })
                .on('end', () => {
                    resolve();
                })
                .on('error', (error) => {
                    reject(error);
                });
        });

        res.json({
            message: 'Successfully read CSV file',
            headers: Object.keys(results[0] || {}),
            sampleData: results
        });
    } catch (error) {
        console.error('Error reading CSV file:', error);
        res.status(500).json({ message: 'Error reading CSV file', error: error.message });
    }
});

// New endpoint for importing Amazon reviews from CSV
app.post('/api/import-amazon-reviews', async (req, res) => {
    const { filename = 'Datafiniti_Amazon_Consumer_Reviews_of_Amazon_Products_May19.csv' } = req.body;
    const filePath = path.join(__dirname, '../rawdata', filename);
    const importedReviews = [];

    if (!fs.existsSync(filePath)) {
        return res.status(404).json({ message: `File not found: ${filename}` });
    }

    try {
        await new Promise((resolve, reject) => {
            fs.createReadStream(filePath)
                .pipe(csv())
                .on('data', async (row) => {
                    const rating = parseInt(row['reviews.rating'], 10);
                    if (isNaN(rating)) return; // Skip rows without a valid rating

                    const sentiment = getSentimentFromRating(rating);
                    const username = row['reviews.username'] || 'Anonymous';

                    let user = null;
                    try {
                        // Find or create user - improved to avoid creating duplicates on re-run
                        user = await User.findOneAndUpdate(
                            { name: username },
                            { $setOnInsert: { email: `${username.toLowerCase().replace(/[^a-z0-9]/g, '')}@amazonreviewer.com`, group: 'Customer', registrationDate: new Date() } },
                            { upsert: true, new: true, setDefaultsOnInsert: true }
                        );
                        if (user.isNew) {
                            console.log(`Created new user: ${user.name}`);
                        }
                    } catch (userError) {
                        console.error(`Error finding/creating user ${username}:`, userError);
                        return; // Skip review if user creation fails
                    }

                    importedReviews.push({
                        reviewText: row['reviews.text'] || '',
                        rating: rating,
                        sentiment: sentiment,
                        productName: row['name'] || '',
                        brand: row['brand'] || '',
                        username: username,
                        reviewDate: row['reviews.date'] ? new Date(row['reviews.date']) : new Date(),
                        sourceFile: filename,
                        reviewer: user._id // Link review to the user
                    });

                    // Process in batches to prevent memory issues
                    if (importedReviews.length >= 1000) { // Batch size of 1000 reviews
                        const batch = importedReviews.splice(0, 1000);
                        try {
                            await AmazonReview.insertMany(batch, { ordered: false }); // ordered: false to continue on individual errors
                            console.log(`Inserted a batch of ${batch.length} Amazon reviews.`);
                        } catch (batchInsertError) {
                            console.error('Error inserting batch:', batchInsertError);
                        }
                    }
                })
                .on('end', async () => {
                    // Insert any remaining reviews
                    if (importedReviews.length > 0) {
                        try {
                            await AmazonReview.insertMany(importedReviews, { ordered: false });
                            console.log(`Inserted final batch of ${importedReviews.length} Amazon reviews.`);
                        } catch (finalBatchInsertError) {
                            console.error('Error inserting final batch:', finalBatchInsertError);
                        }
                    }
                    console.log(`Finished processing ${filename}.`);
                    resolve();
                })
                .on('error', (error) => {
                    console.error('Error during CSV parsing:', error);
                    reject(error);
                });
        });

        res.status(200).json({ message: `Successfully imported ${importedReviews.length} reviews from ${filename}` });
    } catch (error) {
        res.status(500).json({ message: 'Error importing reviews', error: error.message });
    }
});

// New Analytics Endpoints
app.get('/api/analytics/amazon_sentiment_overview', async (req, res) => {
    try {
        const query = {}; // Removed date filtering to show overall sentiment

        const totalCount = await AmazonReview.countDocuments(query);
        if (totalCount === 0) {
            return res.json({ positive: 0, neutral: 0, negative: 0 });
        }

        const positiveCount = await AmazonReview.countDocuments({ ...query, sentiment: 'Positive' });
        const neutralCount = await AmazonReview.countDocuments({ ...query, sentiment: 'Neutral' });
        const negativeCount = await AmazonReview.countDocuments({ ...query, sentiment: 'Negative' });

        res.json({
            positive: Math.round((positiveCount / totalCount) * 100),
            neutral: Math.round((neutralCount / totalCount) * 100),
            negative: Math.round((negativeCount / totalCount) * 100)
        });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Endpoint to get total Amazon reviews count
app.get('/api/analytics/total_amazon_reviews', async (req, res) => {
    try {
        const total = await AmazonReview.countDocuments();
        res.json({ total: total });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Endpoint to get all Amazon reviews
app.get('/api/amazon-reviews', async (req, res) => {
    try {
        const { search } = req.query;
        const query = {};

        if (search) {
            const searchRegex = new RegExp(search, 'i'); // Case-insensitive search
            query.$or = [
                { reviewText: searchRegex },
                { productName: searchRegex },
                { brand: searchRegex },
                { username: searchRegex },
                { sentiment: searchRegex },
                { sourceFile: searchRegex }
            ];
        }

        const reviews = await AmazonReview.find(query).sort({ reviewDate: -1 }).limit(50); // Limit to 50 results for performance
        res.json(reviews);
    } catch (err) {
        console.error('Error fetching Amazon reviews:', err);
        res.status(500).json({ message: err.message });
    }
});

// New endpoint to get Amazon review sentiment over time
app.get('/api/analytics/amazon_sentiment_over_time', async (req, res) => {
    try {
        const sentimentData = await AmazonReview.aggregate([
            { $match: { reviewDate: { $ne: null } } }, // Ensure reviewDate exists
            { $group: {
                _id: {
                    year: { $year: "$reviewDate" },
                    month: { $month: "$reviewDate" }
                },
                totalReviews: { $sum: 1 },
                positiveCount: { $sum: { $cond: [{ $eq: ["$sentiment", "Positive"] }, 1, 0] } },
                neutralCount: { $sum: { $cond: [{ $eq: ["$sentiment", "Neutral"] }, 1, 0] } },
                negativeCount: { $sum: { $cond: [{ $eq: ["$sentiment", "Negative"] }, 1, 0] } }
            }},
            { $project: {
                _id: 0,
                year: "$_id.year",
                month: "$_id.month",
                sentiment_score: {
                    $cond: {
                        if: { $eq: ["$totalReviews", 0] },
                        then: 0,
                        // Calculate a weighted average: Positive = 1, Neutral = 0, Negative = -1
                        else: { $divide: [{ $add: ["$positiveCount", { $multiply: ["$negativeCount", -1] }] }, "$totalReviews"] }
                    }
                }
            }},
            { $sort: { year: 1, month: 1 } }
        ]);

        // Convert sentiment score to a 0-100 scale (e.g., -1 to 1 becomes 0 to 100)
        const formattedSentimentData = sentimentData.map(data => {
            const score = ((data.sentiment_score + 1) / 2) * 100;
            const date = new Date(data.year, data.month - 1); // Month is 0-indexed for Date object
            return {
                month: date.toLocaleString('default', { month: 'short' }),
                sentiment_score: Math.round(score)
            };
        });

        res.json(formattedSentimentData);
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// New Debug Endpoint to check sentiment distribution
app.get('/api/debug/sentiment_distribution', async (req, res) => {
    try {
        const sentimentCounts = await AmazonReview.aggregate([
            { $group: {
                _id: "$sentiment",
                count: { $sum: 1 }
            }}
        ]);
        res.json(sentimentCounts);
    } catch (err) {
        console.error("Error fetching sentiment distribution:", err);
        res.status(500).json({ message: err.message });
    }
});

// New endpoint for Sentiment Trend by Keyword/Product
app.get('/api/analytics/sentiment_trend_by_keyword', async (req, res) => {
    try {
        const { keyword } = req.query;
        const matchQuery = {};

        if (keyword) {
            const keywordRegex = new RegExp(keyword, 'i');
            matchQuery.$or = [
                { reviewText: keywordRegex },
                { productName: keywordRegex }
            ];
        }

        const sentimentData = await AmazonReview.aggregate([
            { $match: matchQuery }, // Filter by keyword
            { $match: { reviewDate: { $ne: null } } }, // Ensure reviewDate exists
            { $group: {
                _id: {
                    year: { $year: "$reviewDate" },
                    month: { $month: "$reviewDate" }
                },
                totalFeedback: { $sum: 1 },
                positiveCount: { $sum: { $cond: [{ $eq: ["$sentiment", "Positive"] }, 1, 0] } },
                neutralCount: { $sum: { $cond: [{ $eq: ["$sentiment", "Neutral"] }, 1, 0] } },
                negativeCount: { $sum: { $cond: [{ $eq: ["$sentiment", "Negative"] }, 1, 0] } }
            }},
            { $project: {
                _id: 0,
                year: "$_id.year",
                month: "$_id.month",
                sentiment_score: {
                    $cond: {
                        if: { $eq: ["$totalFeedback", 0] },
                        then: 0,
                        else: { $divide: [{ $add: ["$positiveCount", { $multiply: ["$negativeCount", -1] }] }, "$totalFeedback"] }
                    }
                }
            }},
            { $sort: { year: 1, month: 1 } }
        ]);

        // Convert sentiment score to a 0-100 scale
        const formattedSentimentData = sentimentData.map(data => {
            const score = ((data.sentiment_score + 1) / 2) * 100;
            const date = new Date(data.year, data.month - 1); // Month is 0-indexed for Date object
            return {
                month: date.toLocaleString('default', { month: 'short', year: '2-digit' }),
                sentiment_score: Math.round(score)
            };
        });

        res.json(formattedSentimentData);
    } catch (err) {
        console.error('Error fetching sentiment trend by keyword:', err);
        res.status(500).json({ message: err.message });
    }
});

// New endpoint for Top/Bottom Performing Products by Sentiment
app.get('/api/analytics/top_bottom_products', async (req, res) => {
    try {
        const { keyword } = req.query;
        const matchQuery = {};

        if (keyword) {
            const keywordRegex = new RegExp(keyword, 'i');
            matchQuery.$or = [
                { productName: keywordRegex },
                { brand: keywordRegex }
            ];
        }

        const productsSentiment = await AmazonReview.aggregate([
            { $match: { ...matchQuery, productName: { $ne: null, $ne: '' } } }, // Ensure product name exists and apply keyword filter
            { $group: {
                _id: '$productName',
                totalReviews: { $sum: 1 },
                positiveCount: { $sum: { $cond: [{ $eq: ['$sentiment', 'Positive'] }, 1, 0] } },
                neutralCount: { $sum: { $cond: [{ $eq: ['$sentiment', 'Neutral'] }, 1, 0] } },
                negativeCount: { $sum: { $cond: [{ $eq: ['$sentiment', 'Negative'] }, 1, 0] } },
                averageRating: { $avg: '$rating' }
            }},
            { $project: {
                _id: 0,
                productName: '$_id',
                totalReviews: 1,
                averageRating: { $round: ['$averageRating', 1] }, // Round to 1 decimal place
                sentiment_score: {
                    $cond: {
                        if: { $eq: ['$totalReviews', 0] },
                        then: 0,
                        else: { $divide: [{ $add: ['$positiveCount', { $multiply: ['$negativeCount', -1] }] }, '$totalReviews'] }
                    }
                }
            }},
            { $sort: { sentiment_score: -1 } } // Sort by sentiment score descending
        ]);

        // Convert sentiment score to a 0-100 scale
        const formattedProducts = productsSentiment.map(product => ({
            ...product,
            sentiment_score: Math.round(((product.sentiment_score + 1) / 2) * 100)
        }));

        // Get top 5 positive and top 5 negative
        const topPositive = formattedProducts.filter(p => p.sentiment_score > 50).slice(0, 5);
        const topNegative = formattedProducts.filter(p => p.sentiment_score < 50).slice(0, 5).sort((a, b) => a.sentiment_score - b.sentiment_score); // Sort negative by score ascending

        res.json({ topPositive, topNegative });
    } catch (err) {
        console.error('Error fetching top/bottom products:', err);
        res.status(500).json({ message: err.message });
    }
});

// New endpoint for User Sentiment Profiles
app.get('/api/analytics/user_sentiment_profiles', async (req, res) => {
    try {
        const userSentimentData = await AmazonReview.aggregate([
            { $match: { username: { $ne: null, $ne: '' } } }, // Ensure username exists
            { $group: {
                _id: '$username',
                totalReviews: { $sum: 1 },
                positiveCount: { $sum: { $cond: [{ $eq: ['$sentiment', 'Positive'] }, 1, 0] } },
                neutralCount: { $sum: { $cond: [{ $eq: ['$sentiment', 'Neutral'] }, 1, 0] } },
                negativeCount: { $sum: { $cond: [{ $eq: ['$sentiment', 'Negative'] }, 1, 0] } }
            }},
            { $project: {
                _id: 0,
                username: '$_id',
                totalReviews: 1,
                positivePercentage: { $round: [{ $multiply: [{ $divide: ['$positiveCount', '$totalReviews'] }, 100] }, 1] },
                neutralPercentage: { $round: [{ $multiply: [{ $divide: ['$neutralCount', '$totalReviews'] }, 100] }, 1] },
                negativePercentage: { $round: [{ $multiply: [{ $divide: ['$negativeCount', '$totalReviews'] }, 100] }, 1] }
            }}
        ]);

        let positiveUsers = 0;
        let neutralUsers = 0;
        let negativeUsers = 0;
        let mixedUsers = 0;

        userSentimentData.forEach(user => {
            if (user.positivePercentage > 70 && user.negativePercentage < 10) {
                positiveUsers++;
            } else if (user.negativePercentage > 70 && user.positivePercentage < 10) {
                negativeUsers++;
            } else if (user.neutralPercentage > 50 && user.positivePercentage < 30 && user.negativePercentage < 30) { // Mostly neutral
                neutralUsers++;
            } else {
                mixedUsers++; // Users with a mix of sentiments
            }
        });

        res.json({
            positiveUsers,
            neutralUsers,
            negativeUsers,
            mixedUsers,
            totalProfiles: userSentimentData.length
        });

    } catch (err) {
        console.error('Error fetching user sentiment profiles:', err);
        res.status(500).json({ message: err.message });
    }
});

// New endpoint for Sentiment Distribution by Product Brand
app.get('/api/analytics/sentiment_by_brand', async (req, res) => {
    try {
        const brandSentimentData = await AmazonReview.aggregate([
            { $match: { brand: { $ne: null, $ne: '' } } }, // Ensure brand exists
            { $group: {
                _id: '$brand',
                totalReviews: { $sum: 1 },
                positiveCount: { $sum: { $cond: [{ $eq: ['$sentiment', 'Positive'] }, 1, 0] } },
                neutralCount: { $sum: { $cond: [{ $eq: ['$sentiment', 'Neutral'] }, 1, 0] } },
                negativeCount: { $sum: { $cond: [{ $eq: ['$sentiment', 'Negative'] }, 1, 0] } }
            }},
            { $project: {
                _id: 0,
                brand: '$_id',
                totalReviews: 1,
                positivePercentage: { $round: [{ $multiply: [{ $divide: ['$positiveCount', '$totalReviews'] }, 100] }, 1] },
                neutralPercentage: { $round: [{ $multiply: [{ $divide: ['$neutralCount', '$totalReviews'] }, 100] }, 1] },
                negativePercentage: { $round: [{ $multiply: [{ $divide: ['$negativeCount', '$totalReviews'] }, 100] }, 1] }
            }},
            { $sort: { totalReviews: -1 } } // Sort by number of reviews
        ]);

        res.json(brandSentimentData);
    } catch (err) {
        console.error('Error fetching sentiment by brand:', err);
        res.status(500).json({ message: err.message });
    }
});

// New endpoint for Most Frequent Keywords in Positive/Negative Reviews
app.get('/api/analytics/most_ffrequent_keywords', async (req, res) => {
    try {
        const positiveReviews = await AmazonReview.find({ sentiment: 'Positive' }, 'reviewText');
        const negativeReviews = await AmazonReview.find({ sentiment: 'Negative' }, 'reviewText');

        const stopWords = new Set([
            'the', 'a', 'an', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
            'to', 'of', 'in', 'on', 'at', 'for', 'with', 'as', 'by', 'from', 'up', 'out', 'down',
            'into', 'over', 'under', 'above', 'below', 'through', 'among', 'between', 'while',
            'about', 'against', 'then', 'here', 'there', 'when', 'where', 'how', 'why', 'what',
            'which', 'who', 'whom', 'this', 'that', 'these', 'those', 'am', 'i', 'he', 'she',
            'it', 'we', 'you', 'they', 'me', 'him', 'her', 'us', 'them', 'my', 'your', 'his',
            'her', 'its', 'our', 'their', 'mine', 'yours', 'hers', 'ours', 'theirs', 'myself',
            'yourself', 'himself', 'herself', 'itself', 'ourselves', 'yourselves', 'themselves',
            'can', 'could', 'would', 'should', 'will', 'may', 'might', 'must', 'have', 'has', 'had',
            'do', 'does', 'did', 'don', 't', 's', 've', 'll', 'd', 're', 'm', 'not', 'no', 'yes',
            'very', 'much', 'more', 'most', 'less', 'least', 'just', 'only', 'even', 'also',
            'such', 'so', 'than', 'too', 'enough', 'well', 'get', 'go', 'say', 'make', 'know',
            'see', 'take', 'come', 'think', 'look', 'want', 'give', 'use', 'find', 'tell',
            'ask', 'work', 'seem', 'feel', 'try', 'leave', 'call', 'good', 'new', 'first',
            'last', 'long', 'great', 'little', 'own', 'other', 'old', 'right', 'big', 'high',
            'different', 'small', 'large', 'next', 'early', 'young', 'important', 'few', 'public',
            'bad', 'same', 'able', 'every', 'like', 'than', 'then', 'now', 'just', 'any', 'each',
            'another', 'every', 'many', 'much', 'some', 'such', 'there', 'these', 'they', 'this',
            'those', 'through', 'to', 'under', 'up', 'very', 'was', 'we', 'well', 'were', 'what',
            'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with', 'you', 'your',
            'it', 'its', 'i', 'me', 'my', 'myself', 'we', 'us', 'our', 'ours', 'ourselves', 'you',
            'your', 'yours', 'yourself', 'yourselves', 'he', 'him', 'his', 'himself', 'she', 'her',
            'hers', 'herself', 'it', 'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves',
            'what', 'which', 'who', 'whom', 'this', 'that', 'these', 'those', 'am', 'is', 'are',
            'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'having', 'do', 'does',
            'did', 'doing', 'a', 'an', 'the', 'and', 'but', 'if', 'or', 'because', 'as', 'until',
            'while', 'of', 'at', 'by', 'for', 'with', 'about', 'against', 'between', 'into',
            'through', 'during', 'before', 'after', 'above', 'below', 'to', 'from', 'up', 'down',
            'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further', 'then', 'once',
            'here', 'there', 'when', 'where', 'why', 'how', 'all', 'any', 'both', 'each',
            'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only',
            'own', 'same', 'so', 'than', 'too', 'very', 's', 't', 'can', 'will', 'just',
            'don', 'should', 'now', 'product', 'review', 'kindle', 'fire', 'amazon', 'echo', 'dot',
            'great', 'good', 'love', 'like', 'work', 'easy', 'use', 'sound', 'quality', 'price',
            'battery', 'life', 'time', 'one', 'get', 'would', 'really', 'much', 'even', 'best',
            'well', 'also', 'little', 'bought', 'back', 'just', 'only', 'new', 'old', 'day', 'days',
            'week', 'weeks', 'month', 'months', 'year', 'years', 'device', 'app', 'update',
            'issues', 'problem', 'customer', 'service', 'bought', 'get', 'got', 'made', 'make',
            'used', 'using', 'had', 'has', 'have', 'very', 'much', 'more', 'most', 'less', 'least',
            'just', 'only', 'even', 'also', 'such', 'so', 'than', 'too', 'enough', 'well', 'get',
            'go', 'say', 'make', 'know', 'see', 'take', 'come', 'think', 'look', 'want', 'give',
            'use', 'find', 'tell', 'ask', 'work', 'seem', 'feel', 'try', 'leave', 'call', 'good',
            'new', 'first', 'last', 'long', 'great', 'little', 'own', 'other', 'old', 'right',
            'big', 'high', 'different', 'small', 'large', 'next', 'early', 'young', 'important',
            'few', 'public', 'bad', 'same', 'able', 'every', 'like', 'than', 'then', 'now', 'just',
            'any', 'each', 'another', 'every', 'many', 'much', 'some', 'such', 'there', 'these',
            'they', 'this', 'those', 'through', 'to', 'under', 'up', 'very', 'was', 'we', 'well',
            'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom', 'why', 'will', 'with',
            'you', 'your', 'it', 'its', 'i', 'me', 'my', 'myself', 'we', 'us', 'our', 'ours',
            'ourselves', 'you', 'your', 'yours', 'yourself', 'yourselves', 'he', 'him', 'his',
            'himself', 'she', 'her', 'hers', 'herself', 'it', 'its', 'itself', 'they', 'them',
            'their', 'theirs', 'themselves', 'what', 'which', 'who', 'whom', 'this', 'that', 'these',
            'those', 'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
            'having', 'do', 'does', 'did', 'doing', 'a', 'an', 'the', 'and', 'but', 'if', 'or',
            'because', 'as', 'until', 'while', 'of', 'at', 'by', 'for', 'with', 'about', 'against',
            'between', 'into', 'through', 'during', 'before', 'after', 'above', 'below', 'to',
            'from', 'up', 'down', 'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further',
            'then', 'once', 'here', 'there', 'when', 'where', 'why', 'how', 'all', 'any', 'both',
            'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only',
            'own', 'same', 'so', 'than', 'too', 'very'
        ]);

        const getWordFrequencies = (reviews) => {
            const wordCounts = {};
            reviews.forEach(review => {
                if (review.reviewText) {
                    const words = review.reviewText.toLowerCase().match(/\b\w+\b/g) || [];
                    words.forEach(word => {
                        if (word.length > 2 && !stopWords.has(word)) { // Filter short words and stop words
                            wordCounts[word] = (wordCounts[word] || 0) + 1;
                        }
                    });
                }
            });
            return Object.entries(wordCounts).sort(([, countA], [, countB]) => countB - countA);
        };

        const topPositiveKeywords = getWordFrequencies(positiveReviews).slice(0, 10); // Top 10
        const topNegativeKeywords = getWordFrequencies(negativeReviews).slice(0, 10); // Top 10

        res.json({ topPositiveKeywords, topNegativeKeywords });

    } catch (err) {
        console.error('Error fetching most frequent keywords:', err);
        res.status(500).json({ message: err.message });
    }
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
}); 