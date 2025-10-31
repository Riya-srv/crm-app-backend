const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema({
  commentText: { type: String, required: true },
  author: String, 
  createdAt: { type: Date, default: Date.now }
});

const tagSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }
});


const leadSchema = new mongoose.Schema({
  name: { type: String, required: true },
  source: { type: String, required: true },
  salesAgent: { type: mongoose.Schema.Types.ObjectId, ref: 'SalesAgent'},
  status: { type: String, required: true },
  tags: [{ type: String }],
  timeToClose: { type: Number, required: true },
  priority: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  comments: [commentSchema]
});

const Lead = mongoose.model('Lead', leadSchema);
module.exports = Lead;


