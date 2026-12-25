
const mongoose = require('mongoose')

const userschema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },

    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true
    },
     phone: {
    type: String,
    trim: true,
    default: null
},
    password: {
        type: String,
        required: true
    },

    // Subscription plan
    plan: {
        type: String,
        enum: ['free', 'starter', 'plus', 'pro'],
        default: 'free'
    },

    // Total prompts included in the current plan
    totalPrompts: {
        type: Number,
        default: 10,
        min: 0
    },

    // Prompts remaining
    remainingPrompts: {
        type: Number,
        default: 10,
        min: 0
    },

    // Subscription validity
    subscriptionStartDate: {
        type: Date,
        default: null
    },

    subscriptionExpiryDate: {
        type: Date,
        default: null
    },

    // Payment/subscription status
    subscriptionStatus: {
        type: String,
        enum: ['inactive', 'active', 'expired'],
        default: 'inactive'
    }

}, {
    timestamps: true
})

const user = mongoose.model('user', userschema)

module.exports = user
