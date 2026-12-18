const Medicine = require("../models/Medicine");

const getMedicines = async (req, res) => {
  try { const medicines = await Medicine.find({ user: req.user.id }).sort({ date: 1, time: 1 }); res.json(medicines); }
  catch (error) { res.status(500).json({ message: error.message }); }
};
const addMedicine = async (req, res) => {
  try { const { medicineName, dosage, date, time, notes } = req.body;
    if (!medicineName || !dosage || !date || !time) return res.status(400).json({ message: "Medicine name, dosage, date and time are required" });
    const medicine = await Medicine.create({ medicineName, dosage, date, time, notes, user: req.user.id });
    res.status(201).json(medicine);
  } catch (error) { res.status(400).json({ message: error.message }); }
};
const updateMedicine = async (req, res) => {
  try { const medicine = await Medicine.findOneAndUpdate({ _id: req.params.id, user: req.user.id }, req.body, { new: true, runValidators: true });
    if (!medicine) return res.status(404).json({ message: "Medicine not found" }); res.json(medicine);
  } catch (error) { res.status(400).json({ message: error.message }); }
};
const deleteMedicine = async (req, res) => {
  try { const medicine = await Medicine.findOneAndDelete({ _id: req.params.id, user: req.user.id });
    if (!medicine) return res.status(404).json({ message: "Medicine not found" }); res.json({ message: "Medicine deleted" });
  } catch (error) { res.status(500).json({ message: error.message }); }
};
module.exports = { getMedicines, addMedicine, updateMedicine, deleteMedicine };
