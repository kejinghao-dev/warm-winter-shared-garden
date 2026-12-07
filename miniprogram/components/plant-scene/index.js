const { stageImage } = require('../../utils/format')

Component({
  properties: {
    plantId: {
      type: String,
      value: 'moonbell'
    },
    stage: {
      type: Number,
      value: 0
    },
    mode: {
      type: String,
      value: 'card'
    },
    waiting: {
      type: Boolean,
      value: false
    },
    effects: {
      type: Boolean,
      value: false
    },
    customImage: {
      type: String,
      value: ''
    }
  },

  data: {
    imageSrc: ''
  },

  lifetimes: {
    attached() {
      this.refresh()
    }
  },

  observers: {
    'plantId, stage, customImage': function onPlantChange() {
      this.refresh()
    }
  },

  methods: {
    refresh() {
      this.setData({
        imageSrc: this.properties.customImage || stageImage(this.properties.plantId, this.properties.stage)
      })
    }
  }
})
