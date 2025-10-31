const mongoose = require('mongoose');

const salesAgentSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: String,
});

const SalesAgent = mongoose.model('SalesAgent', salesAgentSchema);

module.exports = SalesAgent;
