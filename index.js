const express = require("express");
const { initializeDatabase } = require("./db/db.connect");
const Lead = require('./models/leadModel.models'); 
const SalesAgent = require('./models/salesAgentSchema.models');
const Tag = require("./models/tagSchema.models")
require("dotenv").config();
initializeDatabase();



const app = express();

app.use(express.json());

const cors = require('cors');
app.use(cors());

app.post('/leads', async (req, res) => {
  const { name, source, salesAgent, status, tags, timeToClose, priority } = req.body;
  try {
    const newLead = new Lead({
      name,
      source,
      salesAgent,
      status,
      tags,
      timeToClose,
      priority
    });

    const savedLead = await newLead.save();
    res.status(201).json(savedLead);
  } catch (error) {
    console.error('Error creating lead:', error);
    res.status(500).json({ error: 'Failed to create lead' });
  }
});

app.get('/leads', async (req, res) => {
  try {
    const { salesAgent, status, tags, source } = req.query;
    let query = {};

    if (status) query.status = status;
    if (source) query.source = source;
    if (tags) {
      query.tags = { $in: Array.isArray(tags) ? tags : [tags] };
    }


    let agentIds = undefined;
    if (salesAgent) {
      const agents = await SalesAgent.find({ name: { $regex: salesAgent, $options: 'i' } });
      agentIds = agents.map(agent => agent._id);

      if (!agentIds.length) {
        return res.json([]); 
      }
      query.salesAgent = { $in: agentIds };
    }
    const leads = await Lead.find(query).populate('salesAgent');
    res.json(leads);
  } catch (error) {
    console.error('Error fetching leads:', error);
    res.status(500).json({ error: 'Failed to fetch leads' });
  }
});

// GET /leads/:id
app.get('/leads/:id', async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id).populate('salesAgent');
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    res.json(lead);
  } catch (error) {
    console.error('Error fetching lead by id:', error);
    res.status(500).json({ error: 'Failed to fetch lead' });
  }
});

// PATCH /leads/:id
app.patch('/leads/:id', async (req, res) => {
  try {
    const updatedLead = await Lead.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true } // Return updated document
    );
    if (!updatedLead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    res.json(updatedLead);
  } catch (error) {
    console.error('Error updating lead:', error);
    res.status(500).json({ error: 'Failed to update lead' });
  }
});


// DELETE /leads/:id
app.delete('/leads/:id', async (req, res) => {
  try {
    const deletedLead = await Lead.findByIdAndDelete(req.params.id);
    if (!deletedLead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    res.json({ message: 'Lead deleted successfully' });
  } catch (error) {
    console.error('Error deleting lead:', error);
    res.status(500).json({ error: 'Failed to delete lead' });
  }
});




// POST /agents
app.post('/agents', async (req, res) => {
  const { name, email } = req.body;
  try {
    const newAgent = new SalesAgent({ name, email });
    const savedAgent = await newAgent.save();
    res.status(201).json(savedAgent); 
  } catch (error) {
    console.error('Error creating sales agent:', error);
    res.status(500).json({ error: 'Failed to create sales agent' });
  }
});

// GET /agents
app.get('/agents', async (req, res) => {
  try {
    const agents = await SalesAgent.find({});
    res.json(agents);
  } catch (error) {
    console.error('Error fetching sales agents:', error);
    res.status(500).json({ error: 'Failed to fetch sales agents' });
  }
});

// DELETE /agents/:id
app.delete('/agents/:id', async (req, res) => {
  try {
    const deletedAgent = await SalesAgent.findByIdAndDelete(req.params.id);
    if (!deletedAgent) {
      return res.status(404).json({ error: 'Agent not found' });
    }
    res.json({ message: 'Agent deleted successfully' });
  } catch (error) {
    console.error('Error deleting sales agent:', error);
    res.status(500).json({ error: 'Failed to delete sales agent' });
  }
});

// POST /leads/:id/comments
app.post('/leads/:id/comments', async (req, res) => {
  try {
    const { commentText, author } = req.body; // Accept author from request
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    lead.comments.push({ commentText, author });
    await lead.save();
    res.status(201).json({ message: 'Comment added', comment: lead.comments[lead.comments.length - 1] });
  } catch (error) {
    console.error('Error adding comment:', error);
    res.status(500).json({ error: 'Failed to add comment' });
  }
});

// GET /leads/:id/comments
app.get('/leads/:id/comments', async (req, res) => {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    res.json(lead.comments);
  } catch (error) {
    console.error('Error fetching comments:', error);
    res.status(500).json({ error: 'Failed to fetch comments' });
  }
});

// POST /tags
app.post('/tags', async (req, res) => {
  try {
    const { name } = req.body;
    const tag = new Tag({ name });
    await tag.save();
    res.status(201).json(tag);
  } catch (error) {
    res.status(500).json({ error: 'Failed to add tag' });
  }
});

// GET /tags
app.get('/tags', async (req, res) => {
  try {
    const tags = await Tag.find({});
    res.json(tags);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tags' });
  }
});

// GET /report/last-week
app.get('/report/last-week', async (req, res) => {
  try {
    const closeDate = new Date();
    closeDate.setDate(closeDate.getDate() - 7);
    const leads = await Lead.find({
      status: 'Closed',
      updatedAt: { $gte: closeDate }
    });
    res.json(leads);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch report' });
  }
});

// GET /report/pipeline
app.get('/report/pipeline', async (req, res) => {
  try {
    const pipeline = await Lead.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } }
    ]);
    
    res.json(pipeline);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch pipeline' });
  }
});


// GET /report/closed-by-agent
app.get('/report/closed-by-agent', async (req, res) => {
  try {
    const closed = await Lead.aggregate([
      { $match: { status: "Closed" } },
      { $group: { _id: "$salesAgent", closedCount: { $sum: 1 } } }
    ]);
    const results = await Promise.all(
      closed.map(async group => {
        const agent = await SalesAgent.findById(group._id);
        return {
          salesAgentId: group._id,
          salesAgentName: agent ? agent.name : "Unknown",
          closedCount: group.closedCount
        };
      })
    );
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch closed leads by agent' });
  }
});




const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
